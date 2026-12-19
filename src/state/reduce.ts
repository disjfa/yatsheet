import { finishedGame, type Game, newGame, type SavedState } from "../games/Game.ts"
import * as Cribbage from "../games/cribbage/Cribbage.ts"
import * as GinRummy from "../games/gin/GinRummy.ts"
import type { OhHellRound } from "../games/ohhell/OhHell.ts"
import type { GameId, SheetOf } from "../games/registry.ts"
import * as Rounds from "../games/rounds/Rounds.ts"

// ---- Actions: every change to the saved state, as data ----------------------
//
// Components never build a new state themselves. They send an action, and the
// store applies it to the latest state. Two quick changes (fast typing in
// two cells) can't overwrite each other that way.

export type GameAction =
  | {
      readonly _tag: "StartGame"
      readonly gameType: GameId
      readonly title: string
      readonly playerNames: ReadonlyArray<string>
    }
  | { readonly _tag: "SetRoundScore"; readonly round: number; readonly playerId: string; readonly score: number | null }
  | { readonly _tag: "RemoveRound"; readonly round: number }
  | {
      readonly _tag: "SetYahtzeeScore"
      readonly playerId: string
      readonly category: string
      readonly score: number | null
    }
  | { readonly _tag: "SetExtraYahtzees"; readonly playerId: string; readonly count: number }
  | { readonly _tag: "SetOhHellBid"; readonly round: number; readonly playerId: string; readonly bid: number | null }
  | {
      readonly _tag: "SetOhHellTricks"
      readonly round: number
      readonly playerId: string
      readonly tricks: number | null
    }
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

// Applies `f` to the current game's sheet, if there is a current game of
// that type. An action for another game type changes nothing.
const withSheet = <K extends GameId>(
  state: SavedState,
  id: K,
  f: (sheet: SheetOf<K>, game: Game) => SheetOf<K>
): SavedState => {
  const game = state.current
  if (game === null || game.sheet._tag !== id) return state
  return { ...state, current: { ...game, sheet: f(game.sheet as SheetOf<K>, game) } }
}

// Applies `f` to one round of the current Oh Hell game.
const withOhHellRound = (state: SavedState, index: number, f: (round: OhHellRound) => OhHellRound) =>
  withSheet(state, "ohhell", (sheet) => ({ ...sheet, rounds: sheet.rounds.map((r, i) => (i === index ? f(r) : r)) }))

export const reduce = (state: SavedState, action: GameAction, env: Env): SavedState => {
  switch (action._tag) {
    // A game in progress is replaced; the New game page warns about that.
    case "StartGame": {
      const gameId = env.newId()
      const players = action.playerNames.map((name) => ({ id: env.newId(), name }))
      return { ...state, current: newGame(action.gameType, action.title, players, { gameId, now: env.now }) }
    }
    case "SetRoundScore":
      return withSheet(state, "rounds", (sheet, game) => ({
        ...sheet,
        rounds: Rounds.setScore(sheet.rounds, game.players, action.round, action.playerId, action.score)
      }))
    case "RemoveRound":
      return withSheet(state, "rounds", (sheet, game) => ({
        ...sheet,
        rounds: Rounds.removeRound(sheet.rounds, game.players, action.round)
      }))
    case "SetYahtzeeScore":
      return withSheet(state, "yahtzee", (sheet) => ({
        ...sheet,
        columns: {
          ...sheet.columns,
          [action.playerId]: setKey(sheet.columns[action.playerId] ?? {}, action.category, action.score)
        }
      }))
    case "SetExtraYahtzees":
      return withSheet(state, "yahtzee", (sheet) => ({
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
      return withSheet(state, "cribbage", (sheet, game) =>
        action.points > 0 && Cribbage.winner(sheet.pegs, game.players) === null
          ? { ...sheet, pegs: [...sheet.pegs, { playerId: action.playerId, points: action.points }] }
          : sheet
      )
    case "UndoCribbagePeg":
      return withSheet(state, "cribbage", (sheet) => ({ ...sheet, pegs: sheet.pegs.slice(0, -1) }))
    // A hand. None are added once someone has reached 100.
    case "AddGinHand":
      return withSheet(state, "gin", (sheet, game) =>
        GinRummy.winner(sheet.hands, game.players) === null ? { ...sheet, hands: [...sheet.hands, action.hand] } : sheet
      )
    case "UndoGinHand":
      return withSheet(state, "gin", (sheet) => ({ ...sheet, hands: sheet.hands.slice(0, -1) }))
    case "FinishGame":
      return state.current === null
        ? state
        : { current: null, history: [finishedGame(state.current, env.now), ...state.history] }
    case "DiscardGame":
      return { ...state, current: null }
    case "DeleteGame":
      return { ...state, history: state.history.filter((g) => g.id !== action.gameId) }
    case "ClearHistory":
      return { ...state, history: [] }
  }
}
