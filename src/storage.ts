import { KeyValueStore } from "effect/persistence"
import { Atom } from "effect/reactivity"

// An Atom runtime with a KeyValueStore backed by the browser's localStorage.
// Every saved atom (`Atom.kvs`) in the app uses it.
export const storage = Atom.runtime(KeyValueStore.layerStorage(() => localStorage))
