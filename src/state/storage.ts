import { KeyValueStore } from "effect/persistence"
import { Atom } from "effect/reactivity"

export const storage = Atom.runtime(KeyValueStore.layerStorage(() => localStorage))
