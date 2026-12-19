import { describe, expect, it } from "vite-plus/test"
import * as OhHell from "./OhHell.ts"

const players = [{ id: "a" }, { id: "b" }, { id: "c" }]

describe("scoring", () => {
  it("scores the bonus plus per trick for an exact bid, and loses per trick off", () => {
    expect(OhHell.roundScore(0, 0)).toBe(OhHell.EXACT_BONUS)
    expect(OhHell.roundScore(2, 2)).toBe(OhHell.EXACT_BONUS + 2 * OhHell.PER_TRICK)
    expect(OhHell.roundScore(1, 3)).toBe(-2 * OhHell.PER_MISS)
  })
})

describe("the rounds", () => {
  it("start with the whole deck shared out, one card kept back, and go down to 1", () => {
    expect(OhHell.maxCards(6)).toBe(8)
    expect(OhHell.maxCards(4)).toBe(12)
    expect(OhHell.roundPlan(6)).toEqual([8, 7, 6, 5, 4, 3, 2, 1])
  })

  it("move the deal one seat each round; the player after the dealer bids first", () => {
    expect(OhHell.bidOrder(0, players).map((p) => p.id)).toEqual(["b", "c", "a"])
    expect(OhHell.bidOrder(1, players).map((p) => p.id)).toEqual(["c", "a", "b"])
  })
})

describe("forbiddenBid", () => {
  const round = (bids: Record<string, number>): OhHell.OhHellRound => ({ cards: 3, bids, tricks: {} })

  it("is the dealer's bid that would make the bids add up to the cards", () => {
    // Round 0: "a" deals and bids last.
    expect(OhHell.forbiddenBid(round({ b: 1, c: 1 }), 0, players)).toBe(1)
  })

  it("is nothing until the others have bid, or when no bid could add up", () => {
    expect(OhHell.forbiddenBid(round({ b: 1 }), 0, players)).toBeNull()
    expect(OhHell.forbiddenBid(round({ b: 2, c: 2 }), 0, players)).toBeNull()
  })
})

describe("progress", () => {
  it("a round is complete once all bids and tricks are in and the tricks add up", () => {
    const bids = { a: 1, b: 0, c: 1 }
    expect(OhHell.isRoundComplete({ cards: 2, bids, tricks: { a: 1, b: 0, c: 0 } }, players)).toBe(false)
    expect(OhHell.isRoundComplete({ cards: 2, bids, tricks: { a: 1, b: 0, c: 1 } }, players)).toBe(true)
  })

  it("the current round is the first incomplete one, or -1 at the end", () => {
    const done: OhHell.OhHellRound = { cards: 1, bids: { a: 1, b: 0, c: 0 }, tricks: { a: 1, b: 0, c: 0 } }
    expect(OhHell.currentRound([done, OhHell.emptyRound(1)], players)).toBe(1)
    expect(OhHell.currentRound([done], players)).toBe(-1)
    expect(OhHell.total([done, done], "a")).toBe(2 * OhHell.roundScore(1, 1))
  })
})
