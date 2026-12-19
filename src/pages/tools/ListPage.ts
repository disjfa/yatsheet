import { Schema } from "effect"
import { Head, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Button, Card, TextInput } from "../../components/Ui.ts"
import { List } from "../../tools/ListStore.ts"
import { Breadcrumb } from "../../components/Breadcrumb.ts"

// A checklist, saved in localStorage (see ListStore.ts). The items live in the
// shared List atom; this component only keeps the text you're typing.

const ListMessage = UiSchema.TaggedEnum({
  UpdatedDraft: { text: Schema.String },
  SubmittedDraft: {},
  ToggledItem: { id: Schema.Number },
  RemovedItem: { id: Schema.Number },
  ClickedClearDone: {}
})

export const ListPage = Html.component({
  name: "ListPage",
  model: Schema.Struct({ draft: Schema.String }),
  message: ListMessage,
  reads: { list: List }
}).make({
  init: () => ({ draft: "" }),
  update: {
    UpdatedDraft: ($, { text }) => $.evolve({ draft: text }),
    SubmittedDraft: ($) => {
      const text = $.model.draft.trim()
      if (text === "") return $.model
      const items = $.reads.list
      // The next id is one past the highest, so update stays pure.
      const id = items.reduce((max, item) => Math.max(max, item.id), 0) + 1
      return $.evolve({ draft: "" }).run(List.set([...items, { id, text, done: false }]))
    },
    ToggledItem: ($, { id }) => $.run(List.set($.reads.list.map((i) => (i.id === id ? { ...i, done: !i.done } : i)))),
    RemovedItem: ($, { id }) => $.run(List.set($.reads.list.filter((i) => i.id !== id))),
    ClickedClearDone: ($) => $.run(List.set($.reads.list.filter((i) => !i.done)))
  },
  head: () => [Head.title("List")],
  view: (h, model) => {
    const items = h.reads.list
    const left = items.filter((i) => !i.done).length
    const done = items.length - left
    return h.div.class("mx-auto grid max-w-xl gap-8").children(
      h.div
        .class("grid gap-2")
        .children(
          Breadcrumb(h, "List"),
          h.h1.class("text-5xl font-light tracking-tight lowercase sm:text-7xl").children("List")
        ),
      Card(h)
        .class("grid gap-5 p-4 sm:p-6")
        .children(
          h.form
            .class("flex gap-2")
            .on("submit", ListMessage.SubmittedDraft())
            .children(
              TextInput(h)
                .attr("placeholder", "Snacks, who brings what…")
                .attr("aria-label", "New item")
                .value(model.draft)
                .on("input", ({ value }) => ListMessage.UpdatedDraft({ text: value })),
              Button(h, "primary")
                .attr("type", "submit")
                .disabled(model.draft.trim() === "")
                .children("Add")
            ),
          items.length === 0
            ? h.p.class("py-6 text-center text-zinc-500").children("Nothing on the list yet.")
            : h.ul.class("grid gap-2").children(
                items.map((item) =>
                  h.li
                    .key(String(item.id))
                    .class(
                      "flex items-center gap-2 rounded-[4px] border-2 border-black/10 pl-3 dark:border-white/10",
                      item.done && "opacity-60"
                    )
                    .children(
                      h.label.class("flex min-h-12 flex-1 cursor-pointer items-center gap-3").children(
                        h.input
                          .attr("type", "checkbox")
                          .class("size-5 accent-[var(--color-hot)]")
                          .checked(item.done)
                          .on("change", ListMessage.ToggledItem({ id: item.id })),
                        h.span.class(item.done ? "line-through" : "").children(item.text)
                      ),
                      Button(h, "ghost")
                        .class("px-3")
                        .attr("aria-label", `Remove ${item.text}`)
                        .on("click", ListMessage.RemovedItem({ id: item.id }))
                        .children("✕")
                    )
                )
              ),
          items.length > 0 &&
            h.div.class("flex items-center justify-between text-sm text-zinc-600 dark:text-zinc-400").children(
              h.span(`${left} left · ${done} done`),
              Button(h, "ghost")
                .on("click", ListMessage.ClickedClearDone())
                .disabled(done === 0)
                .children("Clear done")
            )
        )
    )
  }
})
