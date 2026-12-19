import { Effect, Option, Schema } from "effect"
import * as Cribbage from "./Cribbage.ts"
import * as GinRummy from "./GinRummy.ts"
import * as OhHell from "./OhHell.ts"
import * as Yahtzee from "./Yahtzee.ts"
import type { EmojiChar } from "../components/Emoji.ts"

// ---- Schemas: the shape of everything we save ------------------------------

export const Player = Schema.Struct({ id: Schema.String, name: Schema.String })
export type Player = typeof Player.Type

// One round: player id → score. A missing key is not filled in yet.
export const Round = Schema.Record(Schema.String, Schema.Number)
export type Round = typeof Round.Type

// The version of each game type's rules and sheet. Bump one when its
// scoring or sheet changes in a way old games can't follow: saved games of
// that type are then dropped on the next load, and all other games are kept.
// A new game type gets its own sheet below, a version here, and a preset.
// History: OhHell 2 = rounds start at the most cards and go down (was 1 up to 7 and back).
export const sheetVersions = { Rounds: 1, Yahtzee: 1, OhHell: 2, Cribbage: 1, GinRummy: 1 } as const

// Games saved before versions existed count as version 1.
const version = Schema.Number.pipe(Schema.withDecodingDefaultKey(Effect.succeed(1)))

// The kinds of score sheet. A `_tag` tells them apart.
export const RoundsSheet = Schema.TaggedStruct("Rounds", {
  version,
  rounds: Schema.Array(Round)
})
export const YahtzeeSheet = Schema.TaggedStruct("Yahtzee", {
  version,
  // player id → (category id → score)
  columns: Schema.Record(Schema.String, Schema.Record(Schema.String, Schema.Number)),
  // player id → number of extra Yahtzees (100 points each)
  extraYahtzees: Schema.Record(Schema.String, Schema.Number)
})
// Oh Hell: the rounds are planned when the game starts (cards per hand),
// and filled in with bids and tricks.
export const OhHellSheet = Schema.TaggedStruct("OhHell", {
  version,
  rounds: Schema.Array(OhHell.OhHellRound)
})
// Cribbage: every peg move, in order, so the board can show the back peg
// and the last move can be undone.
export const CribbageSheet = Schema.TaggedStruct("Cribbage", {
  version,
  pegs: Schema.Array(Cribbage.Peg)
})
// Gin Rummy: every hand, as entered; the points are worked out from them.
export const GinRummySheet = Schema.TaggedStruct("GinRummy", {
  version,
  hands: Schema.Array(GinRummy.Hand)
})
export const Sheet = Schema.Union([RoundsSheet, YahtzeeSheet, OhHellSheet, CribbageSheet, GinRummySheet])
export type Sheet = typeof Sheet.Type

export const Game = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  players: Schema.Array(Player),
  sheet: Sheet,
  startedAt: Schema.Number,
  finishedAt: Schema.NullOr(Schema.Number)
})
export type Game = typeof Game.Type

// Everything the app saves in the browser.
export const SavedState = Schema.Struct({
  current: Schema.NullOr(Game),
  history: Schema.Array(Game)
})
export type SavedState = typeof SavedState.Type

export const emptyState: SavedState = { current: null, history: [] }

// Reads saved data one game at a time. A game that doesn't fit the Schema
// (an old format, a type this version doesn't know, a bad edit) or that was
// saved under older rules (see `sheetVersions`) is dropped, and the others
// are kept; anything else unreadable gives an empty state. Losing a game is
// fine, as long as the app keeps working at game night.
const decodeGame = (raw: unknown): Option.Option<Game> =>
  Option.filter(
    Schema.decodeUnknownOption(Game)(raw),
    (game) => game.sheet.version === sheetVersions[game.sheet._tag]
  )

export const readSavedState = (raw: unknown): SavedState => {
  const saved: { readonly current?: unknown; readonly history?: unknown } =
    typeof raw === "object" && raw !== null ? raw : {}
  return {
    current: Option.getOrNull(decodeGame(saved.current)),
    history: Array.isArray(saved.history) ? saved.history.flatMap((game) => Option.toArray(decodeGame(game))) : []
  }
}

// ---- Game types: what "New game" offers -------------------------------------

export const PresetId = Schema.Literals(["rounds", "yahtzee", "ohhell", "cribbage", "gin"])
export type PresetId = typeof PresetId.Type

// How many players something takes, both ends included.
export type PlayerCount = { readonly min: number; readonly max: number }

// "2", "2–3", "1–12".
export const playersRange = ({ min, max }: PlayerCount): string => (min === max ? `${min}` : `${min}–${max}`)

// "1 player", "2 players", "2–3 players".
export const playersLabel = (count: PlayerCount): string =>
  `${playersRange(count)} ${count.max === 1 ? "player" : "players"}`

export type Preset = {
  readonly id: PresetId
  readonly icon: EmojiChar
  readonly title: string
  readonly description: string
  readonly kind: Sheet["_tag"]
  // How many players can start this game. New game, the rules and the card
  // on Home all read it from here.
  readonly players: PlayerCount
}

export const presets: ReadonlyArray<Preset> = [
  {
    id: "rounds",
    icon: "🗒️",
    title: "Simple rounds",
    description: "Any game. Enter points each round, the totals add up.",
    kind: "Rounds",
    players: { min: 1, max: 12 }
  },
  {
    id: "yahtzee",
    icon: "🎲",
    title: "Yahtzee",
    description: "The full scorecard with upper bonus and extra Yahtzees.",
    kind: "Yahtzee",
    players: { min: 1, max: 12 }
  },
  {
    id: "ohhell",
    icon: "♠️",
    title: "Oh Hell",
    description: "Boerenbridge with a normal deck. Bid your tricks, score only if you hit it.",
    kind: "OhHell",
    players: { min: 2, max: 12 }
  },
  {
    id: "cribbage",
    icon: "♣️",
    title: "Cribbage",
    description: "A pegging board on your phone. Race to 121, with undo.",
    kind: "Cribbage",
    players: { min: 2, max: 3 }
  },
  {
    id: "gin",
    icon: "♥️",
    title: "Gin Rummy",
    description: "Two players. Enter who knocked and the deadwood; undercuts and bonuses add up.",
    kind: "GinRummy",
    players: { min: 2, max: 2 }
  }
]

export const presetById = (id: PresetId): Preset => presets.find((p) => p.id === id) ?? presets[0]!

export const presetOf = (game: Game): Preset => presets.find((p) => p.kind === game.sheet._tag) ?? presets[0]!

// Whether the players named the game. A game started without a name is
// called after its type, so a badge with the type would only repeat it.
export const hasOwnTitle = (game: Game): boolean => game.title !== presetOf(game).title

// ---- Scoring: pure functions over a game -------------------------------------
// The app only adds up. Who wins, and when the game ends, is up to the players.

export const isRoundComplete = (round: Round, players: ReadonlyArray<Player>) =>
  players.every((p) => round[p.id] !== undefined)

// Each player's total.
export const totalOf = (game: Game, playerId: string): number => {
  const sheet = game.sheet
  switch (sheet._tag) {
    case "Rounds":
      return sheet.rounds.reduce((sum, round) => sum + (round[playerId] ?? 0), 0)
    case "Yahtzee":
      return Yahtzee.totals(sheet.columns[playerId] ?? {}, sheet.extraYahtzees[playerId] ?? 0).total
    case "OhHell":
      return OhHell.total(sheet.rounds, playerId)
    case "Cribbage":
      return Cribbage.total(sheet.pegs, playerId)
    case "GinRummy":
      return GinRummy.finalOf(sheet.hands, game.players, playerId).total
  }
}

export type Standing = { readonly player: Player; readonly total: number; readonly rank: number }

// Players sorted by total, highest first. Equal totals share a rank (1, 2, 2, 4).
export const standings = (game: Game): ReadonlyArray<Standing> => {
  const sorted = game.players
    .map((player) => ({ player, total: totalOf(game, player.id) }))
    .sort((a, b) => b.total - a.total)
  return sorted.map((s) => ({ ...s, rank: sorted.findIndex((o) => o.total === s.total) + 1 }))
}

// A Yahtzee game is over when every scorecard is full, Oh Hell after its
// last round, Cribbage at 121, Gin Rummy at 100. Simple rounds end whenever the players say so.
export const isOver = (game: Game): boolean => {
  const sheet = game.sheet
  switch (sheet._tag) {
    case "Rounds":
      return false
    case "Yahtzee":
      return game.players.every((p) => Yahtzee.isColumnComplete(sheet.columns[p.id] ?? {}))
    case "OhHell":
      return OhHell.currentRound(sheet.rounds, game.players) === -1
    case "Cribbage":
      return Cribbage.winner(sheet.pegs, game.players) !== null
    case "GinRummy":
      return GinRummy.winner(sheet.hands, game.players) !== null
  }
}

// Why a game is over, for the "Game over!" bar.
export const overReason = (game: Game): string => {
  switch (game.sheet._tag) {
    case "Rounds":
      return "The game is done."
    case "Yahtzee":
      return "Every scorecard is full."
    case "OhHell":
      return "All rounds are played."
    case "Cribbage":
      return `Someone reached ${Cribbage.WIN}.`
    case "GinRummy":
      return `Someone reached ${GinRummy.GAME_TO}. The bonuses are added.`
  }
}
