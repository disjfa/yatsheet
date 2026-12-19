import { Schema } from "effect"
import { Atom } from "effect/reactivity"
import { UiAtom } from "effect/ui"
import { emptyState, readSavedState, SavedState } from "../games/Game.ts"
import { storage } from "../storage.ts"
import { type GameAction, reduce } from "./reduce.ts"

export type { GameAction }

// The saved games. Every change is a GameAction, applied by the pure
// `reduce` in reduce.ts; this file only connects it to localStorage.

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
