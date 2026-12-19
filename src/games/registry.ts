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

export const GameId = Schema.Literals(["rounds", "yahtzee", "ohhell", "cribbage", "gin"])
export type GameId = typeof GameId.Type

export const Sheet = Schema.Union([Rounds.Sheet, Yahtzee.Sheet, OhHell.Sheet, Cribbage.Sheet, GinRummy.Sheet])
export type Sheet = typeof Sheet.Type

export type SheetOf<K extends GameId> = Extract<Sheet, { readonly _tag: K }>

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

export type AnyGameType = GameType<Sheet, ActionOf<GameId>>

export const allGameTypes: ReadonlyArray<AnyGameType> = GameId.literals.map(gameTypeById)

export function gameTypeById(id: GameId): AnyGameType {
  return gameTypes[id] as unknown as AnyGameType
}

export const gameTypeOf = (sheet: Sheet): AnyGameType => gameTypeById(sheet._tag)
