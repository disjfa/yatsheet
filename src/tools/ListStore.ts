import { Schema } from "effect"
import { Atom } from "effect/reactivity"
import { UiAtom } from "effect/ui"
import { storage } from "../storage.ts"

// The List tool's items, saved in localStorage under their own key, like the
// starred games: a reload keeps them.
export const ListItem = Schema.Struct({ id: Schema.Number, text: Schema.String, done: Schema.Boolean })
export type ListItem = typeof ListItem.Type

const Items = Schema.Array(ListItem)

const listAtom = Atom.kvs({
  runtime: storage,
  key: "yatsheet/list/v1",
  schema: Items,
  defaultValue: () => []
}).pipe(Atom.keepAlive)

// Read with `reads: { list: List }`, write with `List.set(items)`.
export const List = UiAtom.share(listAtom, { name: "List", schema: Items })
