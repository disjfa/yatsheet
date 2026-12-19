import { finishedGame, newGame, type SavedState } from "../games/Game.ts"
import { type ActionOf, type GameId, gameTypeOf } from "../games/registry.ts"

export type SheetAction = {
  readonly [K in GameId]: { readonly _tag: "UpdateSheet"; readonly gameType: K; readonly action: ActionOf<K> }
}[GameId]

export type GameAction =
  | {
      readonly _tag: "StartGame"
      readonly gameType: GameId
      readonly title: string
      readonly playerNames: ReadonlyArray<string>
    }
  | SheetAction
  | { readonly _tag: "FinishGame" }
  | { readonly _tag: "DiscardGame" }
  | { readonly _tag: "DeleteGame"; readonly gameId: string }
  | { readonly _tag: "ClearHistory" }

export const sheetAction = <K extends GameId>(gameType: K, action: ActionOf<K>): GameAction =>
  ({ _tag: "UpdateSheet", gameType, action }) as SheetAction

export type Env = { readonly now: number; readonly newId: () => string }

export const reduce = (state: SavedState, action: GameAction, env: Env): SavedState => {
  switch (action._tag) {
    case "StartGame": {
      const gameId = env.newId()
      const players = action.playerNames.map((name) => ({ id: env.newId(), name }))
      return { ...state, current: newGame(action.gameType, action.title, players, { gameId, now: env.now }) }
    }
    case "UpdateSheet": {
      const game = state.current
      if (game === null || game.sheet._tag !== action.gameType) return state
      const sheet = gameTypeOf(game.sheet).update(game.sheet, action.action, game.players)
      return { ...state, current: { ...game, sheet } }
    }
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
