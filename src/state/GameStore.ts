import { Schema } from "effect"
import { Atom } from "effect/reactivity"
import { UiAtom } from "effect/ui"
import { emptyState, readSavedState, SavedState } from "../games/Game.ts"
import { storage } from "../storage.ts"
import { type GameAction, reduce } from "./reduce.ts"

export type { GameAction }

const savedAtom = Atom.kvs({
  runtime: storage,
  key: "yatsheet/state/v1",
  schema: Schema.Json,
  defaultValue: (): Schema.Json => emptyState
}).pipe(Atom.keepAlive)

const stateAtom = Atom.writable(
  (get) => readSavedState(get(savedAtom)),
  (ctx, action: GameAction) =>
    ctx.set(
      savedAtom,
      reduce(readSavedState(ctx.get(savedAtom)), action, { now: Date.now(), newId: () => crypto.randomUUID() })
    )
).pipe(Atom.keepAlive)

export const Store = UiAtom.share(stateAtom, { name: "Store", schema: SavedState })
