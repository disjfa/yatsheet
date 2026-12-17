import { Schema } from "effect"
import { Head, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Button, Card, TextInput } from "../../../components/Ui.ts"

// CONCEPT: Schemas for richer models, keyed lists, and derived values.
//
// The model holds an array of structs. Each row gets a `.key(...)` so the
// runtime knows which row is which when the list changes. Counts like
// "2 left" are computed in `view`, not stored.
//
// Try: add an "edit" mode per row, or a filter (all / open / done) in the model.

const Todo = Schema.Struct({ id: Schema.Number, text: Schema.String, done: Schema.Boolean })

const TodosMessage = UiSchema.TaggedEnum({
  UpdatedDraft: { text: Schema.String },
  SubmittedDraft: {},
  ToggledTodo: { id: Schema.Number },
  RemovedTodo: { id: Schema.Number },
  ClickedClearDone: {}
})

export const Todos = Html.component({
  name: "Todos",
  model: Schema.Struct({
    draft: Schema.String,
    todos: Schema.Array(Todo),
    nextId: Schema.Number
  }),
  message: TodosMessage
}).make({
  init: () => ({
    draft: "",
    todos: [
      { id: 1, text: "Watch a random video", done: true },
      { id: 2, text: "Read about Effect UI", done: false }
    ],
    nextId: 3
  }),
  update: {
    UpdatedDraft: ($, { text }) => $.evolve({ draft: text }),
    SubmittedDraft: ($) => {
      const text = $.model.draft.trim()
      if (text === "") return $.model
      return $.evolve({
        draft: "",
        todos: (todos) => [...todos, { id: $.model.nextId, text, done: false }],
        nextId: (n) => n + 1
      })
    },
    ToggledTodo: ($, { id }) =>
      $.evolve({ todos: (todos) => todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) }),
    RemovedTodo: ($, { id }) => $.evolve({ todos: (todos) => todos.filter((t) => t.id !== id) }),
    ClickedClearDone: ($) => $.evolve({ todos: (todos) => todos.filter((t) => !t.done) })
  },
  // A component can set the page title too. Watch the browser tab.
  head: ({ model }) => [Head.title(`${model.todos.filter((t) => !t.done).length} todos left`)],
  view: (h, model) => {
    const left = model.todos.filter((t) => !t.done).length
    const done = model.todos.length - left
    return Card(h).class("grid max-w-xl gap-5").children(
      h.form.class("flex gap-2").on("submit", TodosMessage.SubmittedDraft()).children(
        TextInput(h)
          .attr("placeholder", "What needs doing?")
          .attr("aria-label", "New todo")
          .value(model.draft)
          .on("input", ({ value }) => TodosMessage.UpdatedDraft({ text: value })),
        Button(h, "primary").attr("type", "submit").disabled(model.draft.trim() === "").children("Add")
      ),
      model.todos.length === 0
        ? h.p.class("py-6 text-center text-zinc-500").children("Nothing to do. Nice! 🤘")
        : h.ul.class("grid gap-1").children(
          model.todos.map((todo) =>
            h.li
              .key(String(todo.id))
              .class("group flex items-center gap-3 rounded-lg px-3 py-2 transition hover:bg-black/5 dark:hover:bg-white/5")
              .children(
                h.label.class("flex flex-1 cursor-pointer items-center gap-3").children(
                  h.input
                    .attr("type", "checkbox")
                    .class("size-4 accent-red-600")
                    .checked(todo.done)
                    .on("change", TodosMessage.ToggledTodo({ id: todo.id })),
                  h.span.class(todo.done ? "text-zinc-500 line-through" : "text-zinc-900 dark:text-zinc-100").children(todo.text)
                ),
                Button(h, "ghost")
                  .class("px-2 py-1 opacity-0 group-hover:opacity-100 focus-visible:opacity-100")
                  .attr("aria-label", `Remove ${todo.text}`)
                  .on("click", TodosMessage.RemovedTodo({ id: todo.id }))
                  .children("✕")
              )
          )
        ),
      h.div.class("flex items-center justify-between border-t border-black/10 dark:border-white/10 pt-4 text-sm text-zinc-600 dark:text-zinc-400").children(
        h.span(`${left} left · ${done} done`),
        Button(h, "ghost").on("click", TodosMessage.ClickedClearDone()).disabled(done === 0).children("Clear done")
      )
    )
  }
})
