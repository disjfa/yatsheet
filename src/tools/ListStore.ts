import { Schema } from "effect"
import { Atom } from "effect/reactivity"
import { UiAtom } from "effect/ui"
import { storage } from "../storage.ts"

export const ListItem = Schema.Struct({ id: Schema.Number, text: Schema.String, done: Schema.Boolean })
export type ListItem = typeof ListItem.Type

const Items = Schema.Array(ListItem)

const listAtom = Atom.kvs({
  runtime: storage,
  key: "yatsheet/list/v1",
  schema: Items,
  defaultValue: () => []
}).pipe(Atom.keepAlive)

export const List = UiAtom.share(listAtom, { name: "List", schema: Items })
