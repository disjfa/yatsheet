import { Effect, Random, Schema } from "effect"
import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Alert, Button, Card } from "../../../components/Ui.ts"

// CONCEPT: Commands — side effects run by the runtime, results come back as messages.
//
// `update` must stay pure, so it can't wait, call an API or roll a random
// number. It returns `$.run(RollDice.make())` instead: a description of the
// work. The runtime runs it and sends the result back as a message.
// `h.isRunning(RollDice)` tells the view a roll is in flight.
//
// Try: change the delay, the failure chance, or add a `mode: "switch"`
// option to `Command.make` and spam the button.

const DiceMessage = UiSchema.TaggedEnum({
  ClickedRoll: {},
  Rolled: { value: Schema.Number },
  FailedRoll: { reason: Schema.String }
})

// The Command's body is a normal Effect. Here it waits, sometimes fails, and
// returns one of this component's messages.
const RollDice = Command.make("playground/RollDice", {}, () =>
  Effect.gen(function*() {
    yield* Effect.sleep("700 millis")
    const fumble = yield* Random.nextBetween(0, 1)
    if (fumble < 0.2) return DiceMessage.FailedRoll({ reason: "The die fell off the table 🙈" })
    const value = yield* Random.nextIntBetween(1, 6)
    return DiceMessage.Rolled({ value })
  }))

const faces = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"]

export const Dice = Html.component({
  name: "Dice",
  model: Schema.Struct({
    value: Schema.NullOr(Schema.Number),
    error: Schema.NullOr(Schema.String),
    history: Schema.Array(Schema.Number)
  }),
  message: DiceMessage
}).make({
  init: () => ({ value: null, error: null, history: [] }),
  update: {
    ClickedRoll: ($) => $.evolve({ error: null }).run(RollDice.make()),
    Rolled: ($, { value }) =>
      $.evolve({ value, history: (history) => [value, ...history].slice(0, 10) }),
    FailedRoll: ($, { reason }) => $.evolve({ error: reason })
  },
  view: (h, model) => {
    const rolling = h.isRunning(RollDice)
    return Card(h).class("grid justify-items-center gap-6 py-10").children(
      h.p
        .class("text-9xl leading-none select-none", rolling && "animate-spin text-zinc-500", model.value === 6 && !rolling && "text-red-500")
        .children(rolling ? "🎲" : model.value === null ? "🎲" : (faces[model.value - 1] ?? "?")),
      Button(h, "primary").class("w-32").on("click", DiceMessage.ClickedRoll()).disabled(rolling).children(
        rolling ? "Rolling…" : "Roll"
      ),
      model.error && Alert(h).children(model.error),
      model.history.length > 0 &&
        h.div.class("flex flex-wrap items-center justify-center gap-1.5").children(
          h.span.class("mr-1 text-xs text-zinc-500 uppercase tracking-wider").children("History"),
          model.history.map((value, i) =>
            h.span
              .key(String(i))
              .class(
                "grid size-7 place-items-center rounded-md text-sm font-bold tabular-nums",
                value === 6 ? "bg-red-600 text-white" : "bg-black/10 dark:bg-white/10 text-zinc-700 dark:text-zinc-300"
              )
              .children(String(value))
          )
        )
    )
  }
})
