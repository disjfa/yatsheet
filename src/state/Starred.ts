import { Schema } from "effect"
import { Atom } from "effect/reactivity"
import { UiAtom } from "effect/ui"
import { StarId } from "../catalog.ts"
import { storage } from "../storage.ts"

export { StarId }

const StarredItems = Schema.Array(StarId)

const starredAtom = Atom.kvs({
  runtime: storage,
  key: "yatsheet/starred/v2",
  schema: StarredItems,
  defaultValue: () => []
}).pipe(Atom.keepAlive)

export const Starred = UiAtom.share(starredAtom, { name: "Starred", schema: StarredItems })

export const toggle = (starred: ReadonlyArray<StarId>, id: StarId): ReadonlyArray<StarId> =>
  starred.includes(id) ? starred.filter((s) => s !== id) : [...starred, id]
