import { describe, expect, it } from "vite-plus/test"
import * as Rounds from "./Rounds.ts"

const players = [{ id: "a" }, { id: "b" }]

describe("the open row", () => {
  it("is added once the last row is complete, and only then", () => {
    expect(Rounds.withOpenRow([], players)).toEqual([{}])
    expect(Rounds.withOpenRow([{ a: 1 }], players)).toEqual([{ a: 1 }])
    expect(Rounds.withOpenRow([{ a: 1, b: 0 }], players)).toEqual([{ a: 1, b: 0 }, {}])
  })
})

describe("scores", () => {
  it("add up per player, and played leaves out empty rows", () => {
    const rounds = [{ a: 3, b: -2 }, { a: 4, b: 1 }, {}]
    expect(Rounds.total(rounds, "a")).toBe(7)
    expect(Rounds.total(rounds, "b")).toBe(-1)
    expect(Rounds.played(rounds)).toHaveLength(2)
  })
})
