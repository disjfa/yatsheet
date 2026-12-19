import { describe, expect, it } from "vite-plus/test"
import { emptyState, readSavedState, type SavedState } from "../games/Game.ts"
import { GameId } from "../games/registry.ts"
import { type Env, type GameAction, reduce, sheetAction } from "./reduce.ts"

// A clock and ids that count up, so results are the same every run.
const testEnv = (): Env => {
  let id = 0
  return { now: 1000, newId: () => `id${++id}` }
}

// Applies actions in order, from an empty state.
const run = (...actions: ReadonlyArray<GameAction>): SavedState => {
  const env = testEnv()
  return actions.reduce((state, action) => reduce(state, action, env), emptyState)
}

const start = (gameType: GameId, playerNames = ["Ann", "Bob"]): GameAction => ({
  _tag: "StartGame",
  gameType,
  title: "",
  playerNames
})

describe("StartGame", () => {
  it.each(GameId.literals)("starts a %s game with its fresh sheet", (id) => {
    const state = run(start(id))
    expect(state.current?.sheet._tag).toBe(id)
    expect(state.current?.players.map((p) => p.name)).toEqual(["Ann", "Bob"])
    // What's saved reads back the same: a new game survives a reload.
    expect(readSavedState(JSON.parse(JSON.stringify(state)))).toEqual(state)
  })

  it("replaces the game in progress and keeps history", () => {
    const state = run(start("rounds"), { _tag: "FinishGame" }, start("yahtzee"), start("gin"))
    expect(state.current?.sheet._tag).toBe("gin")
    expect(state.history).toHaveLength(1)
  })
})

describe("Simple rounds", () => {
  it("adds an open row once everyone has a score, and can remove a round", () => {
    let state = run(start("rounds"))
    const [a, b] = state.current!.players
    const env = testEnv()
    state = reduce(state, sheetAction("rounds", { _tag: "SetScore", round: 0, playerId: a!.id, score: 5 }), env)
    expect(state.current?.sheet).toMatchObject({ rounds: [{ [a!.id]: 5 }] })
    state = reduce(state, sheetAction("rounds", { _tag: "SetScore", round: 0, playerId: b!.id, score: 0 }), env)
    expect(state.current?.sheet).toMatchObject({ rounds: [{ [a!.id]: 5, [b!.id]: 0 }, {}] })
    state = reduce(state, sheetAction("rounds", { _tag: "SetScore", round: 0, playerId: a!.id, score: null }), env)
    expect(state.current?.sheet).toMatchObject({ rounds: [{ [b!.id]: 0 }, {}] })
    state = reduce(state, sheetAction("rounds", { _tag: "RemoveRound", round: 0 }), env)
    expect(state.current?.sheet).toMatchObject({ rounds: [{}] })
  })

  it("saves a finished game without its open row", () => {
    let state = run(start("rounds", ["Ann"]))
    const [a] = state.current!.players
    state = reduce(state, sheetAction("rounds", { _tag: "SetScore", round: 0, playerId: a!.id, score: 3 }), testEnv())
    state = reduce(state, { _tag: "FinishGame" }, testEnv())
    expect(state.current).toBeNull()
    expect(state.history[0]?.sheet).toMatchObject({ rounds: [{ [a!.id]: 3 }] })
    expect(state.history[0]?.finishedAt).toBe(1000)
  })
})

describe("actions for another game type", () => {
  it("change nothing", () => {
    const state = run(start("yahtzee"))
    const playerId = state.current!.players[0]!.id
    for (const action of [
      sheetAction("rounds", { _tag: "SetScore", round: 0, playerId, score: 1 }),
      sheetAction("cribbage", { _tag: "Peg", playerId, points: 2 }),
      sheetAction("gin", { _tag: "AddHand", hand: { _tag: "Draw" } }),
      sheetAction("ohhell", { _tag: "SetBid", round: 0, playerId, bid: 1 })
    ]) {
      expect(reduce(state, action, testEnv())).toEqual(state)
    }
  })

  it("and without a game in progress, nothing happens", () => {
    expect(run(sheetAction("gin", { _tag: "Undo" }), { _tag: "FinishGame" })).toEqual(emptyState)
  })
})

describe("Yahtzee", () => {
  it("sets and clears a score, and never goes below 0 extra Yahtzees", () => {
    let state = run(start("yahtzee"))
    const playerId = state.current!.players[0]!.id
    const env = testEnv()
    state = reduce(state, sheetAction("yahtzee", { _tag: "SetScore", playerId, category: "fullHouse", score: 25 }), env)
    expect(state.current?.sheet).toMatchObject({ columns: { [playerId]: { fullHouse: 25 } } })
    state = reduce(
      state,
      sheetAction("yahtzee", { _tag: "SetScore", playerId, category: "fullHouse", score: null }),
      env
    )
    expect(state.current?.sheet).toMatchObject({ columns: { [playerId]: {} } })
    state = reduce(state, sheetAction("yahtzee", { _tag: "SetExtraYahtzees", playerId, count: -1 }), env)
    expect(state.current?.sheet).toMatchObject({ extraYahtzees: { [playerId]: 0 } })
  })
})

describe("Oh Hell", () => {
  it("sets bids and tricks in one round only", () => {
    let state = run(start("ohhell", ["Ann", "Bob", "Cas"]))
    const playerId = state.current!.players[0]!.id
    state = reduce(state, sheetAction("ohhell", { _tag: "SetBid", round: 1, playerId, bid: 2 }), testEnv())
    state = reduce(state, sheetAction("ohhell", { _tag: "SetTricks", round: 1, playerId, tricks: 1 }), testEnv())
    const sheet = state.current!.sheet
    if (sheet._tag !== "ohhell") throw new Error("not Oh Hell")
    expect(sheet.rounds[0]).toEqual({ cards: 17, bids: {}, tricks: {} })
    expect(sheet.rounds[1]).toEqual({ cards: 16, bids: { [playerId]: 2 }, tricks: { [playerId]: 1 } })
  })
})

describe("Cribbage", () => {
  it("pegs and undoes, ignores 0 points, and stops at 121", () => {
    let state = run(start("cribbage"))
    const [a, b] = state.current!.players
    const peg = (playerId: string, points: number) =>
      (state = reduce(state, sheetAction("cribbage", { _tag: "Peg", playerId, points }), testEnv()))
    peg(a!.id, 0)
    expect(state.current?.sheet).toMatchObject({ pegs: [] })
    peg(a!.id, 100)
    peg(a!.id, 21)
    peg(b!.id, 5) // someone has won: no more moves
    expect(state.current?.sheet).toMatchObject({ pegs: [{ points: 100 }, { points: 21 }] })
    state = reduce(state, sheetAction("cribbage", { _tag: "Undo" }), testEnv())
    expect(state.current?.sheet).toMatchObject({ pegs: [{ points: 100 }] })
  })
})

describe("Gin Rummy", () => {
  it("adds hands until someone reaches 100, and undoes the last", () => {
    let state = run(start("gin"))
    const [a] = state.current!.players
    const gin = { _tag: "Knock", knocker: a!.id, kind: "gin", knockerDeadwood: 0, otherDeadwood: 80 } as const
    state = reduce(state, sheetAction("gin", { _tag: "AddHand", hand: gin }), testEnv()) // 25 + 80 = 105
    state = reduce(state, sheetAction("gin", { _tag: "AddHand", hand: { _tag: "Draw" } }), testEnv())
    expect(state.current?.sheet).toMatchObject({ hands: [gin] })
    state = reduce(state, sheetAction("gin", { _tag: "Undo" }), testEnv())
    expect(state.current?.sheet).toMatchObject({ hands: [] })
  })
})

describe("history", () => {
  it("discards the game in progress, deletes one game, or clears all", () => {
    const finished = run(
      start("rounds"),
      { _tag: "FinishGame" },
      start("gin"),
      { _tag: "FinishGame" },
      start("yahtzee")
    )
    expect(reduce(finished, { _tag: "DiscardGame" }, testEnv()).current).toBeNull()
    const [newest] = finished.history
    const deleted = reduce(finished, { _tag: "DeleteGame", gameId: newest!.id }, testEnv())
    expect(deleted.history.map((g) => g.sheet._tag)).toEqual(["rounds"])
    expect(reduce(finished, { _tag: "ClearHistory" }, testEnv()).history).toEqual([])
  })
})
