import { Effect, Schema, Stream } from "effect"
import { Command, Head, Subscription, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Button, Card } from "../../components/Ui.ts"
import { keepScreenOn } from "../../components/KeepScreenOn.ts"
import { airhorn, Click, StopSound } from "../../tools/Sound.ts"
import { Breadcrumb } from "../../components/Breadcrumb.ts"

// A stopwatch, or a countdown for turns.
//
// While it runs, `subscriptions` returns a ticking Stream (and keeps the
// screen on); when it stops, the runtime stops the Stream. Each tick carries
// the current time, and the elapsed time is measured against it: counting
// ticks would drift, because browsers delay timers. When a countdown
// hits zero, `update` runs the Alarm Command: a beep and a buzz are side
// effects, so they don't belong in `update` itself.

const Mode = Schema.Literals(["stopwatch", "timer"])
const durations = [30, 60, 120, 180, 300, 600] as const
const TICK_MS = 100

const TimerMessage = UiSchema.TaggedEnum({
  PickedMode: { mode: Mode },
  PickedDuration: { seconds: Schema.Number },
  ClickedStart: {},
  ClickedStop: {},
  ClickedReset: {},
  Ticked: { now: Schema.Number },
  ClickedSilence: {},
  // The air horn has stopped.
  Rang: {}
})

// Time's up: a buzz on phones that can (not iPhones) and the air horn. When
// the horn has stopped, report back.
const Alarm = Command.make("tools/Alarm", {}, () =>
  Effect.gen(function* () {
    navigator.vibrate?.([300, 150, 300, 150, 300])
    yield* airhorn
    return TimerMessage.Rang()
  })
)

const silence = StopSound.make().pipe(Command.asNoop)

const click = Click.make().pipe(Command.asNoop)

// Everything back to zero, not running.
const stopped = { running: false, banked: 0, startedAt: null, done: false, ringing: false }

const elapsedMs = (m: {
  readonly running: boolean
  readonly banked: number
  readonly startedAt: number | null
  readonly now: number
}) => m.banked + (m.running && m.startedAt !== null ? m.now - m.startedAt : 0)

const clock = (totalSeconds: number) => {
  const s = Math.max(0, totalSeconds)
  const minutes = Math.floor(s / 60)
  const seconds = Math.floor(s % 60)
  return `${minutes}:${String(seconds).padStart(2, "0")}`
}

export const TimerPage = Html.component({
  name: "TimerPage",
  model: Schema.Struct({
    mode: Mode,
    duration: Schema.Number,
    running: Schema.Boolean,
    // Time from earlier runs (before the last Stop), in ms.
    banked: Schema.Number,
    // When the current run started, and the latest tick's time.
    startedAt: Schema.NullOr(Schema.Number),
    now: Schema.Number,
    done: Schema.Boolean,
    // The air horn is going (Stop silences it).
    ringing: Schema.Boolean
  }),
  message: TimerMessage
}).make({
  init: () => ({
    mode: "timer" as const,
    duration: 60,
    running: false,
    banked: 0,
    startedAt: null,
    now: 0,
    done: false,
    ringing: false
  }),
  update: {
    // Changing anything also silences the air horn.
    PickedMode: ($, { mode }) => $.evolve({ mode, ...stopped }).run(silence),
    PickedDuration: ($, { seconds }) => $.evolve({ duration: seconds, ...stopped }).run(silence),
    // The run starts at the first tick, which comes right away.
    ClickedStart: ($) =>
      $.evolve($.model.done ? { ...stopped, running: true } : { running: true, startedAt: null }).run(click),
    ClickedStop: ($) => $.evolve({ running: false, banked: elapsedMs($.model), startedAt: null }).run(click),
    ClickedReset: ($) => $.evolve(stopped).run(silence),
    Ticked: ($, { now }) => {
      const next = { ...$.model, now, startedAt: $.model.startedAt ?? now }
      const limit = $.model.duration * 1000
      if (next.mode === "timer" && elapsedMs(next) >= limit) {
        return $.evolve({ ...stopped, banked: limit, done: true, ringing: true }).run(Alarm.make())
      }
      return $.evolve({ now, startedAt: next.startedAt })
    },
    ClickedSilence: ($) => $.evolve({ ringing: false }).run(silence),
    Rang: ($) => $.evolve({ ringing: false })
  },
  subscriptions: ({ model }) => [
    model.running &&
      Subscription.make(
        "tick",
        Stream.tick(`${TICK_MS} millis`).pipe(Stream.map(() => TimerMessage.Ticked({ now: Date.now() })))
      ),
    model.running && keepScreenOn
  ],
  head: () => [Head.title("Timer")],
  view: (h, model) => {
    const elapsed = elapsedMs(model) / 1000
    const isTimer = model.mode === "timer"
    const remaining = model.duration - elapsed
    // The ring: a countdown empties it, the stopwatch fills it once a minute.
    const progress = isTimer ? Math.max(0, remaining) / model.duration : (elapsed % 60) / 60
    const display = isTimer ? clock(Math.ceil(remaining)) : elapsed < 60 ? elapsed.toFixed(1) : clock(elapsed)

    return h.div.class("mx-auto grid max-w-xl gap-8").children(
      h.div
        .class("grid gap-2")
        .children(
          Breadcrumb(h, "Timer"),
          h.h1.class("text-5xl font-light tracking-tight lowercase sm:text-7xl").children("Timer")
        ),
      Card(h)
        .class("grid justify-items-center gap-6 py-8")
        .children(
          // Countdown or stopwatch.
          h.div
            .class("flex gap-3")
            .attr("role", "radiogroup")
            .attr("aria-label", "Mode")
            .children(
              (
                [
                  ["timer", "Countdown"],
                  ["stopwatch", "Stopwatch"]
                ] as const
              ).map(([mode, label]) =>
                h.button
                  .key(mode)
                  .attr("type", "button")
                  .attr("role", "radio")
                  .attr("aria-checked", model.mode === mode ? "true" : "false")
                  .class(
                    "brutal min-h-11 cursor-pointer px-4 font-bold",
                    model.mode === mode ? "bg-pop text-zinc-950" : "bg-white dark:bg-zinc-900"
                  )
                  .on("click", TimerMessage.PickedMode({ mode }))
                  .children(label)
              )
            ),
          isTimer &&
            h.div
              .class("flex flex-wrap justify-center gap-2")
              .attr("aria-label", "Length")
              .children(
                durations.map((seconds) =>
                  h.button
                    .key(String(seconds))
                    .attr("type", "button")
                    .attr("aria-pressed", model.duration === seconds ? "true" : "false")
                    .class(
                      "brutal-sm min-h-10 min-w-14 cursor-pointer px-2 text-sm font-bold tabular-nums",
                      model.duration === seconds ? "bg-pop text-zinc-950" : "bg-white dark:bg-zinc-900"
                    )
                    .on("click", TimerMessage.PickedDuration({ seconds }))
                    .children(seconds < 60 ? `${seconds}s` : `${seconds / 60}m`)
                )
              ),
          h.div
            .class("grid size-60 place-items-center rounded-full p-3", model.done && "animate-pulse")
            .attr("style", `background: conic-gradient(var(--color-hot) ${progress * 360}deg, var(--track) 0)`)
            .children(
              h.div
                .class(
                  "grid size-full place-items-center rounded-full",
                  model.done ? "bg-hot text-zinc-950" : "bg-white dark:bg-zinc-900"
                )
                .attr("aria-live", "polite")
                .children(
                  model.done
                    ? h.p.class("text-4xl font-light lowercase").children("Time's up")
                    : h.p.class("text-6xl font-light tabular-nums").children(display)
                )
            ),
          h.div.class("flex gap-3").children(
            model.ringing
              ? Button(h, "primary")
                  .class("min-h-14 w-32 text-base")
                  .on("click", TimerMessage.ClickedSilence())
                  .children("Stop")
              : model.running
                ? Button(h, "secondary")
                    .class("min-h-14 w-32 text-base")
                    .on("click", TimerMessage.ClickedStop())
                    .children("Stop")
                : Button(h, "primary")
                    .class("min-h-14 w-32 text-base")
                    .on("click", TimerMessage.ClickedStart())
                    .children(model.done ? "Again" : model.banked > 0 ? "Resume" : "Start"),
            Button(h, "ghost")
              .class("min-h-14")
              .on("click", TimerMessage.ClickedReset())
              .disabled(elapsedMs(model) === 0 && !model.running && !model.done)
              .children("Reset")
          )
        )
    )
  }
})
