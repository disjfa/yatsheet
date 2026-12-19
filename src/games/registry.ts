import { Schema } from "effect"
import * as Cribbage from "./cribbage/Cribbage.ts"
import { cribbage } from "./cribbage/index.ts"
import type { GameType } from "./GameType.ts"
import * as GinRummy from "./gin/GinRummy.ts"
import { gin } from "./gin/index.ts"
import * as OhHell from "./ohhell/OhHell.ts"
import { ohhell } from "./ohhell/index.ts"
import * as Rounds from "./rounds/Rounds.ts"
import { rounds } from "./rounds/index.ts"
import * as Yahtzee from "./yahtzee/Yahtzee.ts"
import { yahtzee } from "./yahtzee/index.ts"

// Every game type, by id. A new game type is a folder under src/games/ (see
// GameType.ts), and goes in the four lists below; it won't type-check until
// it's in all four. Its score sheet goes in pages/play/sheets.ts.

// The ids, in the order Home lists the games. One id per game type: in
// URLs, stars, saved games (a sheet's `_tag`) and the code.
export const GameId = Schema.Literals(["rounds", "yahtzee", "ohhell", "cribbage", "gin"])
export type GameId = typeof GameId.Type

// Every kind of sheet, for reading saved games.
export const Sheet = Schema.Union([Rounds.Sheet, Yahtzee.Sheet, OhHell.Sheet, Cribbage.Sheet, GinRummy.Sheet])
export type Sheet = typeof Sheet.Type

export type SheetOf<K extends GameId> = Extract<Sheet, { readonly _tag: K }>

// Each game type's own actions, by id: what its score sheet sends.
type Actions = {
  readonly rounds: Rounds.Action
  readonly yahtzee: Yahtzee.Action
  readonly ohhell: OhHell.Action
  readonly cribbage: Cribbage.Action
  readonly gin: GinRummy.Action
}
export type ActionOf<K extends GameId> = Actions[K]

export const gameTypes: { readonly [K in GameId]: GameType<SheetOf<K>, ActionOf<K>> } = {
  rounds,
  yahtzee,
  ohhell,
  cribbage,
  gin
}

// Any game type, for code that works with every one: its sheet is any
// sheet, and its actions any game's actions.
export type AnyGameType = GameType<Sheet, ActionOf<GameId>>

// All game types, in order.
export const allGameTypes: ReadonlyArray<AnyGameType> = GameId.literals.map(gameTypeById)

// A game type by id, typed for any sheet. Each game type only ever gets its
// own sheet and actions (`gameTypeOf` pairs them by `_tag`), which
// TypeScript can't follow through a lookup by id; hence the cast.
export function gameTypeById(id: GameId): AnyGameType {
  return gameTypes[id] as unknown as AnyGameType
}

// The game type a sheet belongs to.
export const gameTypeOf = (sheet: Sheet): AnyGameType => gameTypeById(sheet._tag)
