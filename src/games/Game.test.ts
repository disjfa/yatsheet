import { describe, expect, it } from "vite-plus/test"
import { emptyState, finishedGame, type Game, newGame, readSavedState, standings } from "./Game.ts"

const players = [
  { id: "a", name: "Ann" },
  { id: "b", name: "Bob" },
  { id: "c", name: "Cas" }
]

const roundsGame = (id: string, rounds: ReadonlyArray<Record<string, number>>): Game => ({
  id,
  title: "Simple rounds",
  players,
  sheet: { _tag: "rounds", version: 1, rounds },
  startedAt: 1,
  finishedAt: null
})

// What localStorage holds: plain JSON.
const saved = (value: unknown) => JSON.parse(JSON.stringify(value))

describe("readSavedState", () => {
  it("gives an empty state for anything unreadable", () => {
    for (const raw of [null, undefined, 42, "nope", [], { current: "x", history: "y" }]) {
      expect(readSavedState(raw)).toEqual(emptyState)
    }
  })

  it("reads back what was saved", () => {
    const state = { current: roundsGame("now", [{ a: 1 }]), history: [roundsGame("old", [{ a: 3, b: 4, c: 5 }])] }
    expect(readSavedState(saved(state))).toEqual(state)
  })

  it("drops a game it can't read and keeps the others", () => {
    const good = roundsGame("good", [{ a: 1 }])
    const state = readSavedState(saved({ current: { id: 1 }, history: [good, { sheet: { _tag: "chess" } }, null] }))
    expect(state).toEqual({ current: null, history: [good] })
  })

  it("drops a game saved under an older version of its game type", () => {
    const old = {
      ...roundsGame("old", []),
      sheet: { _tag: "ohhell", version: 1, rounds: [{ cards: 1, bids: {}, tricks: {} }] }
    }
    expect(readSavedState(saved({ current: old, history: [old] }))).toEqual(emptyState)
  })

  it("counts a sheet without a version as version 1", () => {
    const { version: _, ...sheet } = roundsGame("g", []).sheet
    const state = readSavedState(saved({ current: { ...roundsGame("g", []), sheet }, history: [] }))
    expect(state.current?.sheet.version).toBe(1)
  })

  it("opens games saved with the old sheet names", () => {
    const old = (tag: string, sheet: object) => ({ ...roundsGame(tag, []), sheet: { _tag: tag, version: 1, ...sheet } })
    const state = readSavedState(
      saved({
        current: old("GinRummy", { hands: [{ _tag: "Draw" }] }),
        history: [
          old("Rounds", { rounds: [{ a: 1 }] }),
          old("Yahtzee", { columns: {}, extraYahtzees: {} }),
          old("Cribbage", { pegs: [] }),
          { ...old("OhHell", { rounds: [] }), sheet: { _tag: "OhHell", version: 2, rounds: [] } }
        ]
      })
    )
    expect(state.current?.sheet._tag).toBe("gin")
    expect(state.history.map((g) => g.sheet._tag)).toEqual(["rounds", "yahtzee", "cribbage", "ohhell"])
  })
})

describe("newGame", () => {
  it("is called after its game type when it has no name", () => {
    const game = newGame("yahtzee", "  ", players, { gameId: "g", now: 5 })
    expect(game.title).toBe("Yahtzee")
    expect(game.sheet._tag).toBe("yahtzee")
    expect(game.startedAt).toBe(5)
    expect(newGame("yahtzee", " Friday ", players, { gameId: "g", now: 5 }).title).toBe("Friday")
  })
})

describe("standings", () => {
  it("sorts by total, and equal totals share a rank", () => {
    const game = roundsGame("g", [{ a: 5, b: 9, c: 5 }])
    expect(standings(game).map((s) => [s.player.name, s.total, s.rank])).toEqual([
      ["Bob", 9, 1],
      ["Ann", 5, 2],
      ["Cas", 5, 2]
    ])
  })
})

describe("finishedGame", () => {
  it("is stamped with the time, and the game type tidies its sheet", () => {
    const done = finishedGame(roundsGame("g", [{ a: 1, b: 2, c: 3 }, {}]), 99)
    expect(done.finishedAt).toBe(99)
    expect(done.sheet).toEqual({ _tag: "rounds", version: 1, rounds: [{ a: 1, b: 2, c: 3 }] })
  })
})
