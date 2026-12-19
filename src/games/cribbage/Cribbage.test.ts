import { describe, expect, it } from "vite-plus/test"
import * as Cribbage from "./Cribbage.ts"

const players = [{ id: "a" }, { id: "b" }]
const pegs = (...moves: ReadonlyArray<[string, number]>) => moves.map(([playerId, points]) => ({ playerId, points }))

describe("the pegs", () => {
  it("the front peg is the total and the back peg the score before the last move", () => {
    const moves = pegs(["a", 5], ["b", 2], ["a", 3])
    expect(Cribbage.total(moves, "a")).toBe(8)
    expect(Cribbage.backPeg(moves, "a")).toBe(5)
    expect(Cribbage.backPeg(moves, "b")).toBe(0)
  })

  it("stop at 121, and whoever gets there wins", () => {
    const moves = pegs(["a", 100], ["a", 29])
    expect(Cribbage.total(moves, "a")).toBe(Cribbage.WIN)
    expect(Cribbage.winner(moves, players)?.id).toBe("a")
    expect(Cribbage.winner(pegs(["a", 120]), players)).toBeNull()
  })
})

describe("skunks", () => {
  it("below 91 is a skunk, below 61 a double", () => {
    expect(Cribbage.skunkOf(91)).toBe("none")
    expect(Cribbage.skunkOf(90)).toBe("skunk")
    expect(Cribbage.skunkOf(61)).toBe("skunk")
    expect(Cribbage.skunkOf(60)).toBe("double")
  })
})

describe("the board", () => {
  it("snakes: row 1 left to right, row 2 back", () => {
    expect(Cribbage.holePosition(1)).toEqual({ row: 0, column: 0 })
    expect(Cribbage.holePosition(30)).toEqual({ row: 0, column: 29 })
    expect(Cribbage.holePosition(31)).toEqual({ row: 1, column: 29 })
    expect(Cribbage.holePosition(120)).toEqual({ row: 3, column: 0 })
  })
})
