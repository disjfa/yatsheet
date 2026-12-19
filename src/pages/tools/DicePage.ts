import { Effect, Random, Schema } from "effect"
import { Command, Head, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Button, Card } from "../../components/Ui.ts"
import { Breadcrumb } from "../../components/Breadcrumb.ts"

// Roll a d6, d12 or d20.
//
// `update` must stay pure, so it can't roll a random number itself. It runs a
// Command instead; the runtime runs it and sends the result back as a message.
// The Command returns a fraction (0–1), and `update` turns it into a face for
// the die you picked. Now and then the die falls off the table.

const Sides = Schema.Literals([6, 12, 20])
type Sides = typeof Sides.Type
const allSides: ReadonlyArray<Sides> = [6, 12, 20]

const DiceMessage = UiSchema.TaggedEnum({
  PickedSides: { sides: Sides },
  ClickedRoll: {},
  Rolled: { fraction: Schema.Number },
  FellOff: {}
})

const RollDice = Command.make("tools/RollDice", {}, () =>
  Effect.gen(function* () {
    yield* Effect.sleep("600 millis")
    if ((yield* Random.nextBetween(0, 1)) < 0.05) return DiceMessage.FellOff()
    return DiceMessage.Rolled({ fraction: yield* Random.nextBetween(0, 1) })
  })
)

export const DicePage = Html.component({
  name: "DicePage",
  model: Schema.Struct({
    sides: Sides,
    value: Schema.NullOr(Schema.Number),
    fellOff: Schema.Boolean,
    history: Schema.Array(Schema.Struct({ sides: Sides, value: Schema.Number }))
  }),
  message: DiceMessage
}).make({
  init: () => ({ sides: 6 as const, value: null, fellOff: false, history: [] }),
  update: {
    PickedSides: ($, { sides }) => $.evolve({ sides, value: null, fellOff: false }),
    ClickedRoll: ($) => $.evolve({ fellOff: false }).run(RollDice.make()),
    Rolled: ($, { fraction }) => {
      const value = Math.min($.model.sides, Math.floor(fraction * $.model.sides) + 1)
      return $.evolve({ value, history: (h) => [{ sides: $.model.sides, value }, ...h].slice(0, 12) })
    },
    FellOff: ($) => $.evolve({ value: null, fellOff: true })
  },
  head: () => [Head.title("Dice")],
  view: (h, model) => {
    const rolling = h.isRunning(RollDice)
    const top = model.value === model.sides
    return h.div.class("mx-auto grid max-w-xl gap-8").children(
      h.div
        .class("grid gap-2")
        .children(
          Breadcrumb(h, "Dice"),
          h.h1.class("text-5xl font-light tracking-tight lowercase sm:text-7xl").children("Dice")
        ),
      Card(h)
        .class("grid justify-items-center gap-8 py-10")
        .children(
          // Which die: d6, d12 or d20.
          h.div
            .class("flex gap-3")
            .attr("role", "radiogroup")
            .attr("aria-label", "Die")
            .children(
              allSides.map((sides) =>
                h.button
                  .key(String(sides))
                  .attr("type", "button")
                  .attr("role", "radio")
                  .attr("aria-checked", sides === model.sides ? "true" : "false")
                  .class(
                    "brutal min-h-11 w-16 cursor-pointer text-lg font-bold",
                    sides === model.sides ? "bg-pop text-zinc-950" : "bg-white dark:bg-zinc-900"
                  )
                  .on("click", DiceMessage.PickedSides({ sides }))
                  .children(`d${sides}`)
              )
            ),
          model.fellOff && !rolling
            ? // Fell off the table: an empty spot where the die was.
              h.div
                .class(
                  "grid size-40 place-items-center rounded-[4px] border-4 border-dashed border-zinc-400 text-5xl text-zinc-400 dark:border-zinc-600"
                )
                .attr("aria-label", "The die fell off the table")
                .children("?")
            : h.div
                .class(
                  "brutal grid size-40 place-items-center text-7xl font-light tabular-nums select-none",
                  rolling
                    ? "animate-spin bg-white text-zinc-400 dark:bg-zinc-900"
                    : top
                      ? "bg-hot text-zinc-950"
                      : "bg-pop text-zinc-950"
                )
                .attr("aria-live", "polite")
                .children(rolling ? "…" : model.value === null ? `d${model.sides}` : String(model.value)),
          Button(h, "primary")
            .class("min-h-14 w-40 text-base")
            .on("click", DiceMessage.ClickedRoll())
            .disabled(rolling)
            .children(rolling ? "Rolling…" : "Roll"),
          model.history.length > 0 &&
            h.ol
              .class("flex flex-wrap justify-center gap-2")
              .attr("aria-label", "Earlier rolls")
              .children(
                model.history.map((roll, i) =>
                  h.li
                    .key(String(i))
                    .class(
                      "brutal-sm grid min-w-9 place-items-center px-1.5 py-0.5 text-sm font-bold tabular-nums",
                      roll.value === roll.sides ? "bg-hot text-zinc-950" : "bg-white dark:bg-zinc-900"
                    )
                    .attr("title", `d${roll.sides}`)
                    .children(String(roll.value))
                )
              )
        )
    )
  }
})
