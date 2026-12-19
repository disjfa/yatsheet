import { Schema } from "effect"
import type { PlayerIds } from "../Player.ts"
import { sheetVersion } from "../GameType.ts"
import { setKey } from "../records.ts"

export const Round = Schema.Record(Schema.String, Schema.Number)
export type Round = typeof Round.Type

export const Sheet = Schema.TaggedStruct("rounds", {
  version: sheetVersion,
  rounds: Schema.Array(Round)
})
export type Sheet = typeof Sheet.Type

export const isComplete = (round: Round, players: PlayerIds) => players.every((p) => round[p.id] !== undefined)

export const withOpenRow = (rounds: ReadonlyArray<Round>, players: PlayerIds): ReadonlyArray<Round> => {
  const last = rounds[rounds.length - 1]
  return last === undefined || isComplete(last, players) ? [...rounds, {}] : rounds
}

export const played = (rounds: ReadonlyArray<Round>) => rounds.filter((r) => Object.keys(r).length > 0)

export const total = (rounds: ReadonlyArray<Round>, playerId: string) =>
  rounds.reduce((sum, round) => sum + (round[playerId] ?? 0), 0)

export type Action =
  | { readonly _tag: "SetScore"; readonly round: number; readonly playerId: string; readonly score: number | null }
  | { readonly _tag: "RemoveRound"; readonly round: number }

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
