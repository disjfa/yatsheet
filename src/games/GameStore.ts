import { Schema } from "effect"
import { Atom } from "effect/reactivity"
import { UiAtom } from "effect/ui"
import * as Cribbage from "../domain/Cribbage.ts"
import * as GinRummy from "../domain/GinRummy.ts"
import * as OhHell from "../domain/OhHell.ts"
import { storage } from "../storage.ts"
import { emptyState, type Game, type PresetId, presetById, readSavedState, type Round, SavedState, type Sheet, sheetVersions } from "../domain/Game.ts"

// ---- Actions: every change to the saved state, as data ----------------------
//
// Components never build a new state themselves. They send an action, and the
// store applies it to the latest state. Two quick changes (fast typing in
// two cells) can't overwrite each other that way.

export type GameAction =
  | { readonly _tag: "StartGame"; readonly title: string; readonly playerNames: ReadonlyArray<string>; readonly preset: PresetId }
  | { readonly _tag: "SetRoundScore"; readonly round: number; readonly playerId: string; readonly score: number | null }
  | { readonly _tag: "RemoveRound"; readonly round: number }
  | { readonly _tag: "SetYahtzeeScore"; readonly playerId: string; readonly category: string; readonly score: number | null }
  | { readonly _tag: "SetExtraYahtzees"; readonly playerId: string; readonly count: number }
  | { readonly _tag: "SetOhHellBid"; readonly round: number; readonly playerId: string; readonly bid: number | null }
  | { readonly _tag: "SetOhHellTricks"; readonly round: number; readonly playerId: string; readonly tricks: number | null }
  | { readonly _tag: "PegCribbage"; readonly playerId: string; readonly points: number }
  | { readonly _tag: "UndoCribbagePeg" }
  | { readonly _tag: "AddGinHand"; readonly hand: GinRummy.Hand }
  | { readonly _tag: "UndoGinHand" }
  | { readonly _tag: "FinishGame" }
  | { readonly _tag: "DiscardGame" }
  | { readonly _tag: "DeleteGame"; readonly gameId: string }
  | { readonly _tag: "ClearHistory" }

// What the reducer needs from the outside world. Passed in, so `reduce`
// itself stays pure and is easy to test.
export type Env = { readonly now: number; readonly newId: () => string }

const setKey = <A>(record: { readonly [k: string]: A }, key: string, value: A | null) => {
  const { [key]: _, ...rest } = record
  return value === null ? rest : { ...rest, [key]: value }
}

// A finished game keeps only the rows that have scores (drops the open row).
const withoutEmptyRows = (game: Game): Game =>
  game.sheet._tag === "Rounds"
    ? { ...game, sheet: { ...game.sheet, rounds: game.sheet.rounds.filter((r) => Object.keys(r).length > 0) } }
    : game

// The sheet always ends with one open row: once everyone has a score in the
// last row, a new empty row is added below it.
const withOpenRow = (rounds: ReadonlyArray<Round>, players: ReadonlyArray<{ readonly id: string }>) => {
  const last = rounds[rounds.length - 1]
  return last === undefined || players.every((p) => last[p.id] !== undefined) ? [...rounds, {}] : rounds
}

// A new sheet is stamped with its type's current version (see `sheetVersions`).
const freshSheet = (kind: Sheet["_tag"], players: number): Sheet => {
  switch (kind) {
    case "Rounds":
      return { _tag: "Rounds", version: sheetVersions.Rounds, rounds: [{}] }
    case "Yahtzee":
      return { _tag: "Yahtzee", version: sheetVersions.Yahtzee, columns: {}, extraYahtzees: {} }
    case "OhHell":
      return { _tag: "OhHell", version: sheetVersions.OhHell, rounds: OhHell.roundPlan(players).map(OhHell.emptyRound) }
    case "Cribbage":
      return { _tag: "Cribbage", version: sheetVersions.Cribbage, pegs: [] }
    case "GinRummy":
      return { _tag: "GinRummy", version: sheetVersions.GinRummy, hands: [] }
  }
}

// Applies `f` to the current game, if there is one.
const withCurrent = (state: SavedState, f: (game: Game) => Game): SavedState =>
  state.current === null ? state : { ...state, current: f(state.current) }

const withRounds = (state: SavedState, f: (rounds: Game["sheet"] & { _tag: "Rounds" }) => Sheet) =>
  withCurrent(state, (game) => (game.sheet._tag === "Rounds" ? { ...game, sheet: f(game.sheet) } : game))

const withYahtzee = (state: SavedState, f: (sheet: Game["sheet"] & { _tag: "Yahtzee" }) => Sheet) =>
  withCurrent(state, (game) => (game.sheet._tag === "Yahtzee" ? { ...game, sheet: f(game.sheet) } : game))

// Applies `f` to one round of the current Oh Hell game.
const withOhHellRound = (state: SavedState, index: number, f: (round: OhHell.OhHellRound) => OhHell.OhHellRound) =>
  withCurrent(state, (game) =>
    game.sheet._tag === "OhHell"
      ? { ...game, sheet: { ...game.sheet, rounds: game.sheet.rounds.map((r, i) => (i === index ? f(r) : r)) } }
      : game
  )

export const reduce = (state: SavedState, action: GameAction, env: Env): SavedState => {
  switch (action._tag) {
    case "StartGame": {
      const preset = presetById(action.preset)
      const game: Game = {
        id: env.newId(),
        title: action.title.trim() || preset.title,
        players: action.playerNames.map((name) => ({ id: env.newId(), name })),
        sheet: freshSheet(preset.kind, action.playerNames.length),
        startedAt: env.now,
        finishedAt: null
      }
      // A game in progress is replaced; the New game page warns about that.
      return { ...state, current: game }
    }
    case "SetRoundScore": {
      const players = state.current?.players ?? []
      return withRounds(state, (sheet) => ({
        ...sheet,
        rounds: withOpenRow(
          sheet.rounds.map((round, i) => (i === action.round ? setKey(round, action.playerId, action.score) : round)),
          players
        )
      }))
    }
    case "RemoveRound": {
      const players = state.current?.players ?? []
      return withRounds(state, (sheet) => ({
        ...sheet,
        rounds: withOpenRow(sheet.rounds.filter((_, i) => i !== action.round), players)
      }))
    }
    case "SetYahtzeeScore":
      return withYahtzee(state, (sheet) => ({
        ...sheet,
        columns: {
          ...sheet.columns,
          [action.playerId]: setKey(sheet.columns[action.playerId] ?? {}, action.category, action.score)
        }
      }))
    case "SetExtraYahtzees":
      return withYahtzee(state, (sheet) => ({
        ...sheet,
        extraYahtzees: { ...sheet.extraYahtzees, [action.playerId]: Math.max(0, action.count) }
      }))
    case "SetOhHellBid":
      return withOhHellRound(state, action.round, (round) => ({
        ...round,
        bids: setKey(round.bids, action.playerId, action.bid)
      }))
    case "SetOhHellTricks":
      return withOhHellRound(state, action.round, (round) => ({
        ...round,
        tricks: setKey(round.tricks, action.playerId, action.tricks)
      }))
    // A peg move. Nothing moves once someone has won.
    case "PegCribbage":
      return withCurrent(state, (game) =>
        game.sheet._tag === "Cribbage" && action.points > 0 && Cribbage.winner(game.sheet.pegs, game.players) === null
          ? { ...game, sheet: { ...game.sheet, pegs: [...game.sheet.pegs, { playerId: action.playerId, points: action.points }] } }
          : game
      )
    case "UndoCribbagePeg":
      return withCurrent(state, (game) =>
        game.sheet._tag === "Cribbage" ? { ...game, sheet: { ...game.sheet, pegs: game.sheet.pegs.slice(0, -1) } } : game
      )
    // A hand. None are added once someone has reached 100.
    case "AddGinHand":
      return withCurrent(state, (game) =>
        game.sheet._tag === "GinRummy" && GinRummy.winner(game.sheet.hands, game.players) === null
          ? { ...game, sheet: { ...game.sheet, hands: [...game.sheet.hands, action.hand] } }
          : game
      )
    case "UndoGinHand":
      return withCurrent(state, (game) =>
        game.sheet._tag === "GinRummy" ? { ...game, sheet: { ...game.sheet, hands: game.sheet.hands.slice(0, -1) } } : game
      )
    case "FinishGame":
      return state.current === null
        ? state
        : { current: null, history: [{ ...withoutEmptyRows(state.current), finishedAt: env.now }, ...state.history] }
    case "DiscardGame":
      return { ...state, current: null }
    case "DeleteGame":
      return { ...state, history: state.history.filter((g) => g.id !== action.gameId) }
    case "ClearHistory":
      return { ...state, history: [] }
  }
}

// ---- The atom: saved state that lives in localStorage ----------------------

// The raw JSON under one key. It's checked game by game in `readSavedState`
// rather than as a whole, so one unreadable game can't wipe the rest.
const savedAtom = Atom.kvs({
  runtime: storage,
  key: "yatsheet/state/v1",
  schema: Schema.Json,
  defaultValue: (): Schema.Json => emptyState
}).pipe(Atom.keepAlive)

// The state as components see it. Writing an action applies it to the latest
// saved state and saves the result, which leaves out any game that couldn't
// be read. The clock and random ids are read here, outside the reducer.
const stateAtom = Atom.writable(
  (get) => readSavedState(get(savedAtom)),
  (ctx, action: GameAction) =>
    ctx.set(
      savedAtom,
      reduce(readSavedState(ctx.get(savedAtom)), action, { now: Date.now(), newId: () => crypto.randomUUID() })
    )
).pipe(Atom.keepAlive)

// Shared with components: they list `Store` in `reads` to see the state,
// and run `Store.set(action)` to change it.
export const Store = UiAtom.share(stateAtom, { name: "Store", schema: SavedState })
