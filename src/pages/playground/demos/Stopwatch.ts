import { Schema, Stream } from "effect"
import { Subscription, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Button, Card } from "../../../components/Ui.ts"

// CONCEPT: Subscriptions — "while X is true, listen to Y".
//
// `subscriptions` is a function of the model. While `running` is true it
// returns a ticking Stream, and the runtime runs it. When it's false the
// subscription disappears from the list, and the runtime stops the Stream.
// There is no setInterval/clearInterval to forget.
//
// Try: add a lap button that stores the current time in a `laps` array.

const StopwatchMessage = UiSchema.TaggedEnum({
  ClickedStart: {},
  ClickedStop: {},
  ClickedReset: {},
  Ticked: {}
})

const TICK_MS = 100

export const Stopwatch = Html.component({
  name: "Stopwatch",
  model: Schema.Struct({ running: Schema.Boolean, ticks: Schema.Number }),
  message: StopwatchMessage
}).make({
  init: () => ({ running: false, ticks: 0 }),
  update: {
    ClickedStart: ($) => $.evolve({ running: true }),
    ClickedStop: ($) => $.evolve({ running: false }),
    ClickedReset: () => ({ running: false, ticks: 0 }),
    Ticked: ($) => $.evolve({ ticks: (n) => n + 1 })
  },
  subscriptions: ({ model }) => [
    model.running &&
      Subscription.make(
        "tick",
        Stream.tick(`${TICK_MS} millis`).pipe(
          // `Stream.tick` emits right away; skip that one.
          Stream.drop(1),
          Stream.map(() => StopwatchMessage.Ticked())
        )
      )
  ],
  view: (h, model) => {
    const seconds = (model.ticks * TICK_MS) / 1000
    // One lap of the ring is 60 seconds.
    const progress = (seconds % 60) / 60
    return Card(h).class("grid justify-items-center gap-6 py-10").children(
      h.div
        .class("grid size-56 place-items-center rounded-full p-2 transition-shadow")
        .class(model.running && "shadow-[0_0_60px_-10px] shadow-red-600/60")
        .attr("style", `background: conic-gradient(var(--color-red-600) ${progress * 360}deg, var(--track) 0)`)
        .children(
          h.div.class("grid size-full place-items-center rounded-full bg-zinc-50 dark:bg-zinc-950").children(
            h.p.class("font-mono text-5xl font-bold tabular-nums").children(
              seconds.toFixed(1),
              h.span.class("text-2xl text-zinc-500").children("s")
            )
          )
        ),
      h.div.class("flex gap-2").children(
        model.running
          ? Button(h, "secondary").class("w-24").on("click", StopwatchMessage.ClickedStop()).children("Stop")
          : Button(h, "primary").class("w-24").on("click", StopwatchMessage.ClickedStart()).children("Start"),
        Button(h, "ghost").on("click", StopwatchMessage.ClickedReset()).disabled(model.ticks === 0).children("Reset")
      )
    )
  }
})
