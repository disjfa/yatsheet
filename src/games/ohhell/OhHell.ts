import { Number, Schema } from "effect"
import { sheetVersion } from "../GameType.ts"
import type { PlayerIds } from "../Player.ts"
import { setKey } from "../records.ts"

export const EXACT_BONUS = 10
export const PER_TRICK = 2
export const PER_MISS = 2

export const roundScore = (bid: number, tricks: number): number =>
  bid === tricks ? EXACT_BONUS + PER_TRICK * tricks : -PER_MISS * Math.abs(bid - tricks)

export const maxCards = (players: number) => Math.max(1, Math.floor(51 / Math.max(1, players)))

export const roundPlan = (players: number): ReadonlyArray<number> =>
  Array.from({ length: maxCards(players) }, (_, i) => maxCards(players) - i)

export const OhHellRound = Schema.Struct({
  cards: Schema.Number,
  bids: Schema.Record(Schema.String, Schema.Number),
  tricks: Schema.Record(Schema.String, Schema.Number)
})
export type OhHellRound = typeof OhHellRound.Type

export const emptyRound = (cards: number): OhHellRound => ({ cards, bids: {}, tricks: {} })

export const dealerIndex = (round: number, players: number) => round % Math.max(1, players)

export const bidOrder = <P>(round: number, players: ReadonlyArray<P>): ReadonlyArray<P> => {
  const start = (dealerIndex(round, players.length) + 1) % Math.max(1, players.length)
  return [...players.slice(start), ...players.slice(0, start)]
}

type Ids = PlayerIds

export const allBid = (round: OhHellRound, players: Ids) => players.every((p) => round.bids[p.id] !== undefined)
export const bidTotal = (round: OhHellRound) => Number.sumAll(Object.values(round.bids))
export const trickTotal = (round: OhHellRound) => Number.sumAll(Object.values(round.tricks))

export const forbiddenBid = (round: OhHellRound, index: number, players: Ids): number | null => {
  const dealer = players[dealerIndex(index, players.length)]
  if (dealer === undefined || players.length < 2) return null
  const others = players.filter((p) => p.id !== dealer.id)
  if (!others.every((p) => round.bids[p.id] !== undefined)) return null
  const left = round.cards - Number.sumAll(others.map((p) => round.bids[p.id]!))
  return left >= 0 && left <= round.cards ? left : null
}

export const isRoundComplete = (round: OhHellRound, players: Ids) =>
  allBid(round, players) && players.every((p) => round.tricks[p.id] !== undefined) && trickTotal(round) === round.cards

export const currentRound = (rounds: ReadonlyArray<OhHellRound>, players: Ids) =>
  rounds.findIndex((round) => !isRoundComplete(round, players))

export const scoreOf = (round: OhHellRound, playerId: string): number | null => {
  const bid = round.bids[playerId]
  const tricks = round.tricks[playerId]
  return bid === undefined || tricks === undefined ? null : roundScore(bid, tricks)
}

export const total = (rounds: ReadonlyArray<OhHellRound>, playerId: string) =>
  Number.sumAll(rounds.map((round) => scoreOf(round, playerId) ?? 0))

export const Sheet = Schema.TaggedStruct("ohhell", {
  version: sheetVersion,
  rounds: Schema.Array(OhHellRound)
})
export type Sheet = typeof Sheet.Type

export type Action =
  | { readonly _tag: "SetBid"; readonly round: number; readonly playerId: string; readonly bid: number | null }
  | { readonly _tag: "SetTricks"; readonly round: number; readonly playerId: string; readonly tricks: number | null }

export const update = (sheet: Sheet, action: Action): Sheet => {
  const inRound = (f: (round: OhHellRound) => OhHellRound): Sheet => ({
    ...sheet,
    rounds: sheet.rounds.map((round, i) => (i === action.round ? f(round) : round))
  })
  switch (action._tag) {
    case "SetBid":
      return inRound((round) => ({ ...round, bids: setKey(round.bids, action.playerId, action.bid) }))
    case "SetTricks":
      return inRound((round) => ({ ...round, tricks: setKey(round.tricks, action.playerId, action.tricks) }))
  }
}
