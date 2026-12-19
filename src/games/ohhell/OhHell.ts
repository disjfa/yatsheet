import { Schema } from "effect"
import { sheetVersion } from "../GameType.ts"
import type { PlayerIds } from "../Player.ts"

// Oh Hell (Boerenbridge): a trick-taking game with a normal 52-card deck.
// Each round everyone gets the same number of cards, bids how many tricks
// they'll take, plays, and scores only for hitting the bid exactly.
// Pure data and functions, no UI.

// ---- Scoring (Boerenbridge rules) ---------------------------------------------
// Change these for another variant, and bump the version in index.ts if old
// games shouldn't be scored the new way.
export const EXACT_BONUS = 10 // for hitting your bid exactly
export const PER_TRICK = 2 // per trick taken, when the bid is exact
export const PER_MISS = 2 // lost per trick you were off by

export const roundScore = (bid: number, tricks: number): number =>
  bid === tricks ? EXACT_BONUS + PER_TRICK * tricks : -PER_MISS * Math.abs(bid - tricks)

// ---- The rounds ----------------------------------------------------------------

// The most cards per hand: the whole deck shared out, keeping one card back
// to turn up for trumps. 6 players get 8 cards, 4 players get 12.
export const maxCards = (players: number) => Math.max(1, Math.floor(51 / Math.max(1, players)))

// Start with the most cards and go down one each round: 8 7 … 1.
export const roundPlan = (players: number): ReadonlyArray<number> =>
  Array.from({ length: maxCards(players) }, (_, i) => maxCards(players) - i)

// One round: how many cards, and per player id their bid and tricks taken.
// A missing key is not filled in yet.
export const OhHellRound = Schema.Struct({
  cards: Schema.Number,
  bids: Schema.Record(Schema.String, Schema.Number),
  tricks: Schema.Record(Schema.String, Schema.Number)
})
export type OhHellRound = typeof OhHellRound.Type

export const emptyRound = (cards: number): OhHellRound => ({ cards, bids: {}, tricks: {} })

// The deal moves one seat to the left each round. The player after the
// dealer bids first, and the dealer bids last.
export const dealerIndex = (round: number, players: number) => round % Math.max(1, players)

export const bidOrder = <P>(round: number, players: ReadonlyArray<P>): ReadonlyArray<P> => {
  const start = (dealerIndex(round, players.length) + 1) % Math.max(1, players.length)
  return [...players.slice(start), ...players.slice(0, start)]
}

const sum = (values: ReadonlyArray<number>) => values.reduce((a, b) => a + b, 0)

type Ids = PlayerIds

export const allBid = (round: OhHellRound, players: Ids) => players.every((p) => round.bids[p.id] !== undefined)
export const bidTotal = (round: OhHellRound) => sum(Object.values(round.bids))
export const trickTotal = (round: OhHellRound) => sum(Object.values(round.tricks))

// The dealer's bid may not make the bids add up to the number of cards, so
// someone always misses. Returns the bid the dealer can't make, or null.
export const forbiddenBid = (round: OhHellRound, index: number, players: Ids): number | null => {
  const dealer = players[dealerIndex(index, players.length)]
  if (dealer === undefined || players.length < 2) return null
  const others = players.filter((p) => p.id !== dealer.id)
  if (!others.every((p) => round.bids[p.id] !== undefined)) return null
  const left = round.cards - sum(others.map((p) => round.bids[p.id]!))
  return left >= 0 && left <= round.cards ? left : null
}

// Done: everyone bid, everyone's tricks are in, and they add up to the cards.
export const isRoundComplete = (round: OhHellRound, players: Ids) =>
  allBid(round, players) &&
  players.every((p) => round.tricks[p.id] !== undefined) &&
  trickTotal(round) === round.cards

// The round being played: the first one that isn't complete, or -1 when the
// game is done.
export const currentRound = (rounds: ReadonlyArray<OhHellRound>, players: Ids) =>
  rounds.findIndex((round) => !isRoundComplete(round, players))

// A player's score for one round, once their bid and tricks are both in.
export const scoreOf = (round: OhHellRound, playerId: string): number | null => {
  const bid = round.bids[playerId]
  const tricks = round.tricks[playerId]
  return bid === undefined || tricks === undefined ? null : roundScore(bid, tricks)
}

export const total = (rounds: ReadonlyArray<OhHellRound>, playerId: string) =>
  sum(rounds.map((round) => scoreOf(round, playerId) ?? 0))

// ---- The sheet -------------------------------------------------------------------
// The rounds are planned when the game starts (cards per hand), and filled
// in with bids and tricks.

export const Sheet = Schema.TaggedStruct("ohhell", {
  version: sheetVersion,
  rounds: Schema.Array(OhHellRound)
})
export type Sheet = typeof Sheet.Type
