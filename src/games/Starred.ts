import { Schema } from "effect"
import { Atom } from "effect/reactivity"
import { UiAtom } from "effect/ui"
import { PresetId } from "../domain/Game.ts"
import { storage } from "../storage.ts"

// The game types you starred, saved under their own key. Kept apart from the
// game state so a change here can never break your saved games.
const StarredPresets = Schema.Array(PresetId)

const starredAtom = Atom.kvs({
  runtime: storage,
  // v2: the game types changed (four round variants became one game with options).
  key: "yatsheet/starred/v2",
  schema: StarredPresets,
  defaultValue: () => []
}).pipe(Atom.keepAlive)

// Read with `reads: { starred: Starred }`, write with `Starred.set(list)`.
// A star click is one change at a time, so setting the whole list is fine.
export const Starred = UiAtom.share(starredAtom, { name: "Starred", schema: StarredPresets })

export const toggle = (starred: ReadonlyArray<PresetId>, id: PresetId): ReadonlyArray<PresetId> =>
  starred.includes(id) ? starred.filter((s) => s !== id) : [...starred, id]
