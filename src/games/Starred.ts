import { Schema } from "effect"
import { Atom } from "effect/reactivity"
import { UiAtom } from "effect/ui"
import { storage } from "../storage.ts"

// What can be starred on Home: the game types and the tools.
export const StarId = Schema.Literals(["rounds", "yahtzee", "ohhell", "cribbage", "dice", "list", "timer"])
export type StarId = typeof StarId.Type

// What you starred, saved under its own key. Kept apart from the game state
// so a change here can never break your saved games. Saves from before the
// tools could be starred still read fine: they only hold game ids.
const StarredItems = Schema.Array(StarId)

const starredAtom = Atom.kvs({
  runtime: storage,
  // v2: the game types changed (four round variants became one game with options).
  key: "yatsheet/starred/v2",
  schema: StarredItems,
  defaultValue: () => []
}).pipe(Atom.keepAlive)

// Read with `reads: { starred: Starred }`, write with `Starred.set(list)`.
// A star click is one change at a time, so setting the whole list is fine.
export const Starred = UiAtom.share(starredAtom, { name: "Starred", schema: StarredItems })

export const toggle = (starred: ReadonlyArray<StarId>, id: StarId): ReadonlyArray<StarId> =>
  starred.includes(id) ? starred.filter((s) => s !== id) : [...starred, id]
