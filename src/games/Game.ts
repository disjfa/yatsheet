import { Option, Schema } from "effect"
import { Player } from "./Player.ts"
import { type GameId, gameTypeById, gameTypeOf, Sheet } from "./registry.ts"
import type { GameType } from "./GameType.ts"

// A game, in progress or finished, and everything the app saves. What's
// particular to a game type lives in its folder; this file only works
// through the game type (see registry.ts).

// ---- Schemas: the shape of everything we save ------------------------------

export const Game = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  players: Schema.Array(Player),
  // Its `_tag` is the game type's id.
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

// ---- Reading saved data ------------------------------------------------------

// Sheets used to be tagged with their own names. Saved games with those
// tags get the game type's id, so they still open.
const oldTags: { readonly [tag: string]: GameId } = {
  Rounds: "rounds",
  Yahtzee: "yahtzee",
  OhHell: "ohhell",
  Cribbage: "cribbage",
  GinRummy: "gin"
}

const withCurrentTag = (raw: unknown): unknown => {
  if (typeof raw !== "object" || raw === null || !("sheet" in raw)) return raw
  const sheet = raw.sheet
  if (typeof sheet !== "object" || sheet === null || !("_tag" in sheet) || typeof sheet._tag !== "string") return raw
  const tag = oldTags[sheet._tag]
  return tag === undefined ? raw : { ...raw, sheet: { ...sheet, _tag: tag } }
}

// Reads saved data one game at a time. A game that doesn't fit the Schema
// (an old format, a type this version doesn't know, a bad edit) or that was
// saved under an older version of its game type is dropped, and the others
// are kept; anything else unreadable gives an empty state. Losing a game is
// fine, as long as the app keeps working at game night.
const decodeGame = (raw: unknown): Option.Option<Game> =>
  Option.filter(
    Schema.decodeUnknownOption(Game)(withCurrentTag(raw)),
    (game) => game.sheet.version === gameTypeOf(game.sheet).version
  )

export const readSavedState = (raw: unknown): SavedState => {
  const saved: { readonly current?: unknown; readonly history?: unknown } =
    typeof raw === "object" && raw !== null ? raw : {}
  return {
    current: Option.getOrNull(decodeGame(saved.current)),
    history: Array.isArray(saved.history) ? saved.history.flatMap((game) => Option.toArray(decodeGame(game))) : []
  }
}

// ---- A game, through its game type ---------------------------------------------

export const gameTypeOfGame = (game: Game): GameType<Sheet> => gameTypeOf(game.sheet)

// A new game, not started yet: the sheet its game type starts with.
export const newGame = (
  id: GameId,
  title: string,
  players: ReadonlyArray<Player>,
  env: { readonly gameId: string; readonly now: number }
): Game => {
  const gameType = gameTypeById(id)
  return {
    id: env.gameId,
    // A game started without a name is called after its type.
    title: title.trim() || gameType.title,
    players,
    sheet: gameType.freshSheet(players),
    startedAt: env.now,
    finishedAt: null
  }
}

// Whether the players named the game. A game started without a name is
// called after its type, so a badge with the type would only repeat it.
export const hasOwnTitle = (game: Game): boolean => game.title !== gameTypeOfGame(game).title

// The app only adds up. Who wins, and when the game ends, is up to the
// players, unless the game type ends it (see `isOver`).

export const totalOf = (game: Game, playerId: string): number =>
  gameTypeOfGame(game).total(game.sheet, game.players, playerId)

export const isOver = (game: Game): boolean => gameTypeOfGame(game).isOver(game.sheet, game.players)

export const overReason = (game: Game): string => gameTypeOfGame(game).overReason

export type Standing = { readonly player: Player; readonly total: number; readonly rank: number }

// Players sorted by total, highest first. Equal totals share a rank (1, 2, 2, 4).
export const standings = (game: Game): ReadonlyArray<Standing> => {
  const sorted = game.players
    .map((player) => ({ player, total: totalOf(game, player.id) }))
    .sort((a, b) => b.total - a.total)
  return sorted.map((s) => ({ ...s, rank: sorted.findIndex((o) => o.total === s.total) + 1 }))
}

// The game as saved to history: finished now, its sheet tidied by its type.
export const finishedGame = (game: Game, now: number): Game => {
  const finished = gameTypeOfGame(game).finished
  return { ...game, sheet: finished === undefined ? game.sheet : finished(game.sheet), finishedAt: now }
}
