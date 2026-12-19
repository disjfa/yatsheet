import { Number, Schema } from "effect"
import type { PlayerIds } from "../Player.ts"
import { sheetVersion } from "../GameType.ts"

// Cribbage: a race to 121 on a pegging board. The app is the board: each
// score is a peg move, so the board can show a front and a back peg like a
// real one, and the last move can be undone. Pure data and functions, no UI.

export const WIN = 121
// Below these when someone wins: skunked, or double skunked.
export const SKUNK_LINE = 91
export const DOUBLE_SKUNK_LINE = 61

// One peg move: who scored, and how many points.
export const Peg = Schema.Struct({ playerId: Schema.String, points: Schema.Number })
export type Peg = typeof Peg.Type

const pointsOf = (pegs: ReadonlyArray<Peg>, playerId: string) =>
  pegs.filter((p) => p.playerId === playerId).map((p) => p.points)

// Where the front peg is. The board ends at 121.
export const total = (pegs: ReadonlyArray<Peg>, playerId: string) =>
  Math.min(WIN, Number.sumAll(pointsOf(pegs, playerId)))

// Where the back peg is: the score before the last move.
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

// ---- The board's layout ----------------------------------------------------------
// 120 holes in 4 rows of 30, in groups of 5. The track snakes: row 1 runs
// left to right, row 2 back, and so on, like a real board. Hole 0 is the
// start, 121 the finish.

export const HOLES_PER_ROW = 30
export const ROWS = 4

// Row (0–3) and column (0–29, left to right) of holes 1–120.
export const holePosition = (hole: number): { readonly row: number; readonly column: number } => {
  const index = hole - 1
  const row = Math.floor(index / HOLES_PER_ROW)
  const along = index % HOLES_PER_ROW
  return { row, column: row % 2 === 0 ? along : HOLES_PER_ROW - 1 - along }
}

// ---- The sheet -------------------------------------------------------------------
// Every peg move, in order, so the board can show the back peg and the last
// move can be undone.

export const Sheet = Schema.TaggedStruct("cribbage", {
  version: sheetVersion,
  pegs: Schema.Array(Peg)
})
export type Sheet = typeof Sheet.Type

// ---- Playing ----------------------------------------------------------------------

// What the board sends: points pegged, or the last move undone.
export type Action =
  | { readonly _tag: "Peg"; readonly playerId: string; readonly points: number }
  | { readonly _tag: "Undo" }

// Nothing moves once someone has won, and only points above 0 count.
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
