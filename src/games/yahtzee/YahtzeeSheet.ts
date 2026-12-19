import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as Yahtzee from "./Yahtzee.ts"
import { Store } from "../../state/GameStore.ts"
import { sheetAction } from "../../state/reduce.ts"

// The Yahtzee scorecard: a row per category, a column per player. No typing:
// pick the score from a list, or tap a fixed-score box to cycle
// empty → points → scratched (0). The sums and bonuses fill in by themselves.

const YahtzeeSheetMessage = UiSchema.TaggedEnum({
  PickedScore: { playerId: Schema.String, category: Schema.String, value: Schema.String },
  TappedFixed: { playerId: Schema.String, category: Schema.String, points: Schema.Number },
  ChangedExtraYahtzees: { playerId: Schema.String, delta: Schema.Number }
})

// The scores a category can have, for its dropdown.
const optionsFor = (category: Yahtzee.Category): ReadonlyArray<number> => {
  switch (category.input._tag) {
    case "count": {
      const face = category.input.face
      return [0, 1, 2, 3, 4, 5].map((n) => n * face)
    }
    case "sum":
      // Scratched, or the sum of five dice.
      return [0, ...Array.from({ length: 26 }, (_, i) => i + 5)]
    case "fixed":
      return [0, category.input.points]
  }
}

export const YahtzeeSheet = Html.component({
  name: "YahtzeeSheet",
  model: Schema.Null,
  message: YahtzeeSheetMessage,
  reads: { state: Store }
}).make({
  init: () => null,
  update: {
    PickedScore: ($, { playerId, category, value }) =>
      $.run(
        Store.set(
          sheetAction("yahtzee", { _tag: "SetScore", playerId, category, score: value === "" ? null : Number(value) })
        )
      ),
    TappedFixed: ($, { playerId, category, points }) => {
      const game = $.reads.state.current
      if (game === null || game.sheet._tag !== "yahtzee") return $.model
      const now = game.sheet.columns[playerId]?.[category]
      // empty → points → 0 (scratched) → empty
      const next = now === undefined ? points : now === points ? 0 : null
      return $.run(Store.set(sheetAction("yahtzee", { _tag: "SetScore", playerId, category, score: next })))
    },
    ChangedExtraYahtzees: ($, { playerId, delta }) => {
      const game = $.reads.state.current
      if (game === null || game.sheet._tag !== "yahtzee") return $.model
      const count = (game.sheet.extraYahtzees[playerId] ?? 0) + delta
      return $.run(Store.set(sheetAction("yahtzee", { _tag: "SetExtraYahtzees", playerId, count })))
    }
  },
  view: (h) => {
    const game = h.reads.state.current
    if (game === null || game.sheet._tag !== "yahtzee") return h.p("No Yahtzee game in progress.")
    const { columns, extraYahtzees } = game.sheet
    const players = game.players.map((p) => {
      const column = columns[p.id] ?? {}
      return {
        ...p,
        column,
        totals: Yahtzee.totals(column, extraYahtzees[p.id] ?? 0),
        filled: Yahtzee.filledCount(column)
      }
    })
    // Whose turn: the player with the fewest boxes filled (first one on a tie).
    const fewest = Math.min(...players.map((p) => p.filled))
    const upNext = fewest < Yahtzee.categories.length ? players.find((p) => p.filled === fewest)?.id : undefined

    // `table-fixed` + `w-full`: the table always fits the screen. Player
    // columns share the space left of the category column; nothing scrolls.
    const cell = "px-0.5 py-1 sm:px-2"
    const labelCell = "w-28 px-2 py-2 text-left sm:w-52 sm:px-3"
    const control =
      "h-11 w-full min-w-0 rounded-[4px] px-0 text-center text-base font-semibold tabular-nums transition sm:px-2"

    const categoryRow = (category: Yahtzee.Category) =>
      h.tr
        .key(category.id)
        .class("border-b border-black/5 dark:border-white/5")
        .children(
          h.th
            .class(labelCell)
            .children(
              h.div.class("text-sm leading-tight font-medium sm:text-base").children(category.label),
              h.div.class("hidden text-xs font-normal text-zinc-500 sm:block").children(category.hint)
            ),
          players.map((p) => {
            const score = p.column[category.id]
            return h.td
              .key(p.id)
              .class(cell, p.id === upNext && "bg-red-500/[.06]")
              .children(
                category.input._tag === "fixed"
                  ? h.button
                      .attr("type", "button")
                      .attr("aria-label", `${p.name}, ${category.label}`)
                      .class(
                        control,
                        "cursor-pointer active:scale-95",
                        score === undefined
                          ? "border-2 border-dashed border-black/20 text-zinc-400 dark:border-white/20 dark:text-zinc-600"
                          : score === 0
                            ? "bg-black/5 dark:bg-white/5 text-zinc-500 line-through"
                            : "brutal-sm bg-pop font-bold text-zinc-950"
                      )
                      .on(
                        "click",
                        YahtzeeSheetMessage.TappedFixed({
                          playerId: p.id,
                          category: category.id,
                          points: category.input.points
                        })
                      )
                      .children(score === undefined ? String(category.input.points) : String(score))
                  : h.select
                      .attr("aria-label", `${p.name}, ${category.label}`)
                      .class(
                        control,
                        "cursor-pointer appearance-none bg-transparent [text-align-last:center] focus:bg-pop focus:text-zinc-950 focus:shadow-[4px_4px_0_0_var(--color-hot)] focus:outline-none",
                        score === undefined
                          ? "text-zinc-400 dark:text-zinc-600"
                          : score === 0
                            ? "text-zinc-500"
                            : "text-zinc-950 dark:text-white"
                      )
                      .value(score === undefined ? "" : String(score))
                      .on("change", ({ value }) =>
                        YahtzeeSheetMessage.PickedScore({ playerId: p.id, category: category.id, value })
                      )
                      .children(
                        h.option.attr("value", "").children("–"),
                        optionsFor(category).map((n) =>
                          h.option
                            .key(String(n))
                            .attr("value", String(n))
                            .children(n === 0 ? "0 ✕" : String(n))
                        )
                      )
              )
          })
        )

    const sumRow = (
      label: string,
      values: ReadonlyArray<{ readonly main: string; readonly sub?: string }>,
      strong = false
    ) =>
      h.tr.class("border-y-2 border-[var(--ink)] bg-pop text-zinc-950").children(
        h.th.class(labelCell, "text-xs font-semibold text-zinc-600 dark:text-zinc-400 uppercase").children(label),
        values.map((v, i) =>
          h.td
            .key(String(i))
            .class(cell, "py-2 text-center tabular-nums")
            .children(
              h.div.class(strong ? "text-xl font-black sm:text-2xl" : "font-semibold").children(v.main),
              v.sub !== undefined && h.div.class("text-[11px] text-zinc-500").children(v.sub)
            )
        )
      )

    return h.div.class("brutal bg-white dark:bg-zinc-900").children(
      h.table.class("w-full table-fixed border-collapse text-sm").children(
        h.thead.children(
          h.tr.class("border-b border-black/10 dark:border-white/10").children(
            h.th.class(labelCell, "py-3 text-xs font-semibold text-zinc-500 uppercase").children(""),
            players.map((p) =>
              h.th
                .key(p.id)
                .class(cell, "py-3 text-center")
                .children(
                  h.div.class("truncate font-semibold").children(p.name),
                  h.div
                    .class(
                      "text-[11px] font-normal",
                      p.id === upNext ? "text-red-600 dark:text-red-400" : "text-zinc-500"
                    )
                    .children(p.id === upNext ? "● turn" : `${p.filled}/${Yahtzee.categories.length}`)
                )
            )
          )
        ),
        h.tbody.children(
          Yahtzee.categories.filter((c) => c.section === "upper").map(categoryRow),
          sumRow(
            `Bonus +${Yahtzee.UPPER_BONUS}`,
            players.map((p) =>
              p.totals.upperBonus > 0
                ? { main: `+${p.totals.upperBonus}`, sub: `${p.totals.upperSum} pts` }
                : { main: String(p.totals.upperSum), sub: `${Yahtzee.UPPER_BONUS_THRESHOLD - p.totals.upperSum} to go` }
            )
          ),
          Yahtzee.categories.filter((c) => c.section === "lower").map(categoryRow),
          h.tr.class("border-b border-black/10 dark:border-white/10").children(
            h.th.class(labelCell).children(
              h.div.class("text-sm leading-tight font-medium sm:text-base").children("Extra Yahtzees"),
              // Official rule: after scoring 50 in the Yahtzee box, each extra Yahtzee is +100.
              h.div.class("text-xs font-normal text-zinc-500").children(`+${Yahtzee.EXTRA_YAHTZEE_BONUS} each`)
            ),
            players.map((p) => {
              const count = extraYahtzees[p.id] ?? 0
              // Only with a scored (not scratched) Yahtzee box.
              const allowed = p.column["yahtzee"] === 50
              return h.td
                .key(p.id)
                .class(cell)
                .children(
                  h.select
                    .attr("aria-label", `${p.name}, extra Yahtzees`)
                    .class(
                      control,
                      "cursor-pointer appearance-none bg-transparent [text-align-last:center] focus:bg-pop focus:text-zinc-950 focus:shadow-[4px_4px_0_0_var(--color-hot)] focus:outline-none disabled:opacity-30",
                      count > 0 ? "text-red-800 dark:text-red-200" : "text-zinc-400 dark:text-zinc-600"
                    )
                    .disabled(!allowed && count === 0)
                    .value(String(count))
                    .on("change", ({ value }) =>
                      YahtzeeSheetMessage.ChangedExtraYahtzees({ playerId: p.id, delta: Number(value) - count })
                    )
                    .children(
                      [0, 1, 2, 3, 4, 5].map((n) =>
                        h.option
                          .key(String(n))
                          .attr("value", String(n))
                          .children(n === 0 ? "0" : `${n}×`)
                      )
                    )
                )
            })
          )
        ),
        h.tfoot.children(
          sumRow(
            "Total",
            players.map((p) => ({ main: String(p.totals.total) })),
            true
          )
        )
      )
    )
  }
})
