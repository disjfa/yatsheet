import { Schema } from "effect"
import type { PlayerIds } from "../Player.ts"
import { sheetVersion } from "../GameType.ts"
import { setKey } from "../records.ts"

// Simple rounds: a score sheet for any game played in rounds. Players
// across, rounds down; the app only adds up. Pure data and functions, no UI.

// One round: player id → score. A missing key is not filled in yet.
export const Round = Schema.Record(Schema.String, Schema.Number)
export type Round = typeof Round.Type

export const Sheet = Schema.TaggedStruct("rounds", {
  version: sheetVersion,
  rounds: Schema.Array(Round)
})
export type Sheet = typeof Sheet.Type

export const isComplete = (round: Round, players: PlayerIds) => players.every((p) => round[p.id] !== undefined)

// The sheet always ends with one open row: once everyone has a score in the
// last row, a new empty row is added below it.
export const withOpenRow = (rounds: ReadonlyArray<Round>, players: PlayerIds): ReadonlyArray<Round> => {
  const last = rounds[rounds.length - 1]
  return last === undefined || isComplete(last, players) ? [...rounds, {}] : rounds
}

// The rounds that have any score: a finished game drops the open row.
export const played = (rounds: ReadonlyArray<Round>) => rounds.filter((r) => Object.keys(r).length > 0)

export const total = (rounds: ReadonlyArray<Round>, playerId: string) =>
  rounds.reduce((sum, round) => sum + (round[playerId] ?? 0), 0)

// ---- Playing ----------------------------------------------------------------------

// What the sheet sends: a score typed (null clears it), or a round removed.
export type Action =
  | { readonly _tag: "SetScore"; readonly round: number; readonly playerId: string; readonly score: number | null }
  | { readonly _tag: "RemoveRound"; readonly round: number }

// Either way the sheet keeps its open row.
export const update = (sheet: Sheet, action: Action, players: PlayerIds): Sheet => {
  switch (action._tag) {
    case "SetScore":
      return {
        ...sheet,
        rounds: withOpenRow(
          sheet.rounds.map((round, i) => (i === action.round ? setKey(round, action.playerId, action.score) : round)),
          players
        )
      }
    case "RemoveRound":
      return {
        ...sheet,
        rounds: withOpenRow(
          sheet.rounds.filter((_, i) => i !== action.round),
          players
        )
      }
  }
}
