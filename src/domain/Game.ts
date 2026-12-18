import { Effect, Option, Schema } from "effect"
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
export const sheetVersions = { Rounds: 1, Yahtzee: 1 } as const

// Games saved before versions existed count as version 1.
const version = Schema.Number.pipe(Schema.withDecodingDefaultKey(Effect.succeed(1)))

// The two kinds of score sheet. A `_tag` tells them apart.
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
export const Sheet = Schema.Union([RoundsSheet, YahtzeeSheet])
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

export const PresetId = Schema.Literals(["rounds", "yahtzee"])
export type PresetId = typeof PresetId.Type

export type Preset = {
  readonly id: PresetId
  readonly icon: EmojiChar
  readonly title: string
  readonly description: string
  readonly kind: "Rounds" | "Yahtzee"
}

export const presets: ReadonlyArray<Preset> = [
  {
    id: "rounds",
    icon: "🗒️",
    title: "Simple rounds",
    description: "Any game. Enter points each round, the totals add up.",
    kind: "Rounds"
  },
  {
    id: "yahtzee",
    icon: "🎲",
    title: "Yahtzee",
    description: "The full scorecard with upper bonus and extra Yahtzees.",
    kind: "Yahtzee"
  }
]

export const presetById = (id: PresetId): Preset => presets.find((p) => p.id === id) ?? presets[0]!

export const presetOf = (game: Game): Preset => presetById(game.sheet._tag === "Yahtzee" ? "yahtzee" : "rounds")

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

// A Yahtzee game is over when every scorecard is full. Simple rounds end
// whenever the players say so.
export const isOver = (game: Game): boolean => {
  const sheet = game.sheet
  return sheet._tag === "Yahtzee" && game.players.every((p) => Yahtzee.isColumnComplete(sheet.columns[p.id] ?? {}))
}
