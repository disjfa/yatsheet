import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Button, Card } from "../../../components/Ui.ts"

// CONCEPT: model → message → update → view.
//
// The whole loop in one component. Every click sends a message; `update`
// returns a new model; `view` draws it. Nothing is mutated.
//
// Try: add a "×2" button. You need a message, a handler and a button.
// TypeScript tells you if you forget the handler.

const CounterMessage = UiSchema.TaggedEnum({
  ClickedIncrement: {},
  ClickedDecrement: {},
  // A message can carry data.
  ClickedAdd: { amount: Schema.Number },
  ClickedReset: {}
})

export const Counter = Html.component({
  name: "Counter",
  model: Schema.Struct({ count: Schema.Number }),
  message: CounterMessage
}).make({
  init: () => ({ count: 0 }),
  update: {
    // `$.evolve` updates some fields; a function receives the old value.
    ClickedIncrement: ($) => $.evolve({ count: (n) => n + 1 }),
    ClickedDecrement: ($) => $.evolve({ count: (n) => n - 1 }),
    ClickedAdd: ($, { amount }) => $.evolve({ count: (n) => n + amount }),
    // Or return a whole new model.
    ClickedReset: () => ({ count: 0 })
  },
  view: (h, model) =>
    Card(h).class("grid justify-items-center gap-6 py-10").children(
      // Classes can depend on the model: the number turns red below zero.
      h.p
        .class(
          "text-8xl font-black tabular-nums transition-colors",
          model.count < 0 ? "text-red-500" : model.count > 0 ? "text-zinc-950 dark:text-white" : "text-zinc-400 dark:text-zinc-600"
        )
        .children(String(model.count)),
      h.div.class("flex flex-wrap justify-center gap-2").children(
        Button(h).class("w-14").on("click", CounterMessage.ClickedDecrement()).children("−1"),
        Button(h, "primary").class("w-14").on("click", CounterMessage.ClickedIncrement()).children("+1"),
        Button(h).class("w-14").on("click", CounterMessage.ClickedAdd({ amount: 10 })).children("+10"),
        Button(h, "ghost").on("click", CounterMessage.ClickedReset()).disabled(model.count === 0).children("Reset")
      ),
      // Plain JS in views: `&&` renders nothing when false.
      model.count < 0 && h.p.class("text-sm text-red-600 dark:text-red-400").children("Below zero!")
    )
})
