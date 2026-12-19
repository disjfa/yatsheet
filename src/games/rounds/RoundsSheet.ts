import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { medal } from "../../components/Ui.ts"
import { standings } from "../Game.ts"
import { Store } from "../../state/GameStore.ts"
import { sheetAction } from "../../state/reduce.ts"

// The score sheet for round-based games: one table, players across, rounds
// down, every cell an input. Once everyone has a score in the last row, the
// store adds a new empty row below it. Totals are computed in `view`, never
// stored.

const RoundsSheetMessage = UiSchema.TaggedEnum({
  // The raw text from the input. `update` decides what it means.
  EnteredScore: { round: Schema.Number, playerId: Schema.String, value: Schema.String },
  ClickedRemoveRound: { round: Schema.Number }
})

export const RoundsSheet = Html.component({
  name: "RoundsSheet",
  model: Schema.Null,
  message: RoundsSheetMessage,
  reads: { state: Store }
}).make({
  init: () => null,
  update: {
    EnteredScore: ($, { round, playerId, value }) => {
      // Empty clears the box. Half-typed text like "-" is ignored until it's a number.
      if (value.trim() === "")
        return $.run(Store.set(sheetAction("rounds", { _tag: "SetScore", round, playerId, score: null })))
      const score = Number(value)
      return Number.isFinite(score)
        ? $.run(Store.set(sheetAction("rounds", { _tag: "SetScore", round, playerId, score })))
        : $.model
    },
    ClickedRemoveRound: ($, { round }) => $.run(Store.set(sheetAction("rounds", { _tag: "RemoveRound", round })))
  },
  view: (h) => {
    const game = h.reads.state.current
    if (game === null || game.sheet._tag !== "rounds") return h.p("No round-based game in progress.")
    const { rounds } = game.sheet
    const ranks = new Map(standings(game).map((s) => [s.player.id, s]))
    const last = rounds.length - 1

    return h.section.class("grid gap-2").children(
      // `table-fixed` + `w-full`: player columns share the width, nothing scrolls.
      h.div.class("brutal bg-white dark:bg-zinc-900").children(
        h.table.class("w-full table-fixed border-collapse").children(
          h.thead.children(
            h.tr.class("border-b-2 border-[var(--ink)]").children(
              h.th.class("w-10 py-2 text-xs font-normal text-zinc-500").children("#"),
              game.players.map((p) =>
                h.th.key(p.id).class("truncate px-0.5 py-2 text-center text-sm font-bold").children(p.name)
              )
            )
          ),
          h.tbody.children(
            rounds.map((round, r) => {
              const open = r === last
              return h.tr
                .key(String(r))
                .class("border-b border-black/5 dark:border-white/5", open && "bg-pop/25")
                .children(
                  // Tap a round number to remove that round.
                  h.th.class("px-0.5").children(
                    open
                      ? h.span
                          .class("grid h-12 place-items-center text-sm text-zinc-500 tabular-nums")
                          .children(String(r + 1))
                      : h.button
                          .attr("type", "button")
                          .attr("aria-label", `Remove round ${r + 1}`)
                          .attr("title", "Remove round")
                          .class(
                            "group grid h-12 w-full cursor-pointer place-items-center rounded-[4px] text-sm text-zinc-500 tabular-nums",
                            "hover:bg-hot hover:text-zinc-950"
                          )
                          .on("click", RoundsSheetMessage.ClickedRemoveRound({ round: r }))
                          .children(
                            h.span.class("group-hover:hidden").children(String(r + 1)),
                            h.span.class("hidden group-hover:inline").children("✕")
                          )
                  ),
                  game.players.map((p) =>
                    h.td
                      .key(p.id)
                      .class("px-0.5 py-1 sm:px-1")
                      .children(
                        h.input
                          .attr("type", "number")
                          // "Next" on the phone keyboard jumps to the next player's box.
                          .attr("enterkeyhint", "next")
                          .attr("placeholder", open ? "–" : "0")
                          .attr("aria-label", `${p.name}, round ${r + 1}`)
                          .class(
                            "h-12 w-full min-w-0 rounded-[4px] px-0 text-center text-lg font-bold tabular-nums",
                            "placeholder:text-zinc-300 dark:placeholder:text-zinc-700",
                            "focus:bg-pop focus:text-zinc-950 focus:shadow-[4px_4px_0_0_var(--color-hot)] focus:outline-none",
                            open ? "brutal-sm bg-white dark:bg-zinc-950" : "bg-transparent"
                          )
                          .value(round[p.id] === undefined ? "" : String(round[p.id]))
                          .on("input", ({ value }) =>
                            RoundsSheetMessage.EnteredScore({ round: r, playerId: p.id, value })
                          )
                      )
                  )
                )
            })
          ),
          h.tfoot.children(
            h.tr.class("border-t-2 border-[var(--ink)] bg-pop text-zinc-950").children(
              h.th.class("py-2 text-xs font-normal").children("Σ"),
              game.players.map((p) => {
                const s = ranks.get(p.id)
                return h.td
                  .key(p.id)
                  .class("px-0.5 py-2 text-center")
                  .children(
                    h.div.class("text-xl font-black tabular-nums sm:text-2xl").children(String(s?.total ?? 0)),
                    h.div.class("text-sm leading-none").children(s === undefined ? "" : medal(h, s.rank))
                  )
              })
            )
          )
        )
      ),
      h.p
        .class("px-1 text-xs text-zinc-500")
        .children("A new row appears when everyone has a score. Type 0 for no points. Tap a round number to remove it.")
    )
  }
})
