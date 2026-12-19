import { Option, Schema } from "effect"
import { Player } from "./Player.ts"
import { type AnyGameType, type GameId, gameTypeById, gameTypeOf, Sheet } from "./registry.ts"

export const Game = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  players: Schema.Array(Player),
  sheet: Sheet,
  startedAt: Schema.Number,
  finishedAt: Schema.NullOr(Schema.Number)
})
export type Game = typeof Game.Type

export const SavedState = Schema.Struct({
  current: Schema.NullOr(Game),
  history: Schema.Array(Game)
})
export type SavedState = typeof SavedState.Type

export const emptyState: SavedState = { current: null, history: [] }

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

export const gameTypeOfGame = (game: Game): AnyGameType => gameTypeOf(game.sheet)

export const newGame = (
  id: GameId,
  title: string,
  players: ReadonlyArray<Player>,
  env: { readonly gameId: string; readonly now: number }
): Game => {
  const gameType = gameTypeById(id)
  return {
    id: env.gameId,
    title: title.trim() || gameType.title,
    players,
    sheet: gameType.freshSheet(players),
    startedAt: env.now,
    finishedAt: null
  }
}

export const hasOwnTitle = (game: Game): boolean => game.title !== gameTypeOfGame(game).title

export const totalOf = (game: Game, playerId: string): number =>
  gameTypeOfGame(game).total(game.sheet, game.players, playerId)

export const isOver = (game: Game): boolean => gameTypeOfGame(game).isOver(game.sheet, game.players)

export const overReason = (game: Game): string => gameTypeOfGame(game).overReason

export type Standing = { readonly player: Player; readonly total: number; readonly rank: number }

export const standings = (game: Game): ReadonlyArray<Standing> => {
  const sorted = game.players
    .map((player) => ({ player, total: totalOf(game, player.id) }))
    .sort((a, b) => b.total - a.total)
  return sorted.map((s) => ({ ...s, rank: sorted.findIndex((o) => o.total === s.total) + 1 }))
}

export const finishedGame = (game: Game, now: number): Game => {
  const finished = gameTypeOfGame(game).finished
  return { ...game, sheet: finished === undefined ? game.sheet : finished(game.sheet), finishedAt: now }
}
