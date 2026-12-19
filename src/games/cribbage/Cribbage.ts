import { Number, Schema } from "effect"
import type { PlayerIds } from "../Player.ts"
import { sheetVersion } from "../GameType.ts"

export const WIN = 121
export const SKUNK_LINE = 91
export const DOUBLE_SKUNK_LINE = 61

export const Peg = Schema.Struct({ playerId: Schema.String, points: Schema.Number })
export type Peg = typeof Peg.Type

const pointsOf = (pegs: ReadonlyArray<Peg>, playerId: string) =>
  pegs.filter((p) => p.playerId === playerId).map((p) => p.points)

export const total = (pegs: ReadonlyArray<Peg>, playerId: string) =>
  Math.min(WIN, Number.sumAll(pointsOf(pegs, playerId)))

export const backPeg = (pegs: ReadonlyArray<Peg>, playerId: string) => {
  const points = pointsOf(pegs, playerId)
  return Math.min(WIN, Number.sumAll(points.slice(0, -1)))
}

export const winner = <P extends { readonly id: string }>(
  pegs: ReadonlyArray<Peg>,
  players: ReadonlyArray<P>
): P | null => players.find((p) => total(pegs, p.id) >= WIN) ?? null

export type Skunk = "none" | "skunk" | "double"

export const skunkOf = (score: number): Skunk =>
  score < DOUBLE_SKUNK_LINE ? "double" : score < SKUNK_LINE ? "skunk" : "none"

export const HOLES_PER_ROW = 30
export const ROWS = 4

export const holePosition = (hole: number): { readonly row: number; readonly column: number } => {
  const index = hole - 1
  const row = Math.floor(index / HOLES_PER_ROW)
  const along = index % HOLES_PER_ROW
  return { row, column: row % 2 === 0 ? along : HOLES_PER_ROW - 1 - along }
}

export const Sheet = Schema.TaggedStruct("cribbage", {
  version: sheetVersion,
  pegs: Schema.Array(Peg)
})
export type Sheet = typeof Sheet.Type

export type Action =
  | { readonly _tag: "Peg"; readonly playerId: string; readonly points: number }
  | { readonly _tag: "Undo" }

export const update = (sheet: Sheet, action: Action, players: PlayerIds): Sheet => {
  switch (action._tag) {
    case "Peg":
      return action.points > 0 && winner(sheet.pegs, players) === null
        ? { ...sheet, pegs: [...sheet.pegs, { playerId: action.playerId, points: action.points }] }
        : sheet
    case "Undo":
      return { ...sheet, pegs: sheet.pegs.slice(0, -1) }
  }
}
