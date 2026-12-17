import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Button, Card, medal } from "../../components/Ui.ts"
import { isRoundComplete, standings } from "../../domain/Game.ts"
import { Store } from "../../games/GameStore.ts"

// The score sheet for round-based games, built for phones at a game table:
//
// 1. "This round": one big input per player, in seating order. Go around the
//    table, then tap Next round. Empty counts as 0.
// 2. "Earlier rounds": a compact table to fix mistakes.
//
// Totals and ranks are computed in `view`, never stored.

const RoundsSheetMessage = UiSchema.TaggedEnum({
  // The raw text from the input. `update` decides what it means.
  EnteredScore: { round: Schema.Number, playerId: Schema.String, value: Schema.String },
  ClickedNextRound: {},
  ClickedRemoveRound: { round: Schema.Number }
})

const scoreInput = <M>(h: Html.H<M>) =>
  h.input
    .attr("type", "number")
    // "Next" on the phone keyboard jumps to the next player's box.
    .attr("enterkeyhint", "next")
    .attr("placeholder", "–")
    .class(
      "rounded-xl bg-zinc-50 dark:bg-zinc-950 text-center font-bold tabular-nums ring-1 ring-black/10 dark:ring-white/10 transition",
      "placeholder:text-zinc-300 dark:placeholder:text-zinc-700 focus:ring-2 focus:ring-red-500 focus:outline-none"
    )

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
      if (value.trim() === "") return $.run(Store.set({ _tag: "SetRoundScore", round, playerId, score: null }))
      const score = Number(value)
      return Number.isFinite(score) ? $.run(Store.set({ _tag: "SetRoundScore", round, playerId, score })) : $.model
    },
    ClickedNextRound: ($) => $.run(Store.set({ _tag: "AddRound" })),
    ClickedRemoveRound: ($, { round }) => $.run(Store.set({ _tag: "RemoveRound", round }))
  },
  view: (h) => {
    const game = h.reads.state.current
    if (game === null || game.sheet._tag !== "Rounds") return h.p("No round-based game in progress.")
    const { rounds } = game.sheet
    const ranks = new Map(standings(game).map((s) => [s.player.id, s]))
    const currentIndex = rounds.length - 1
    const current = rounds[currentIndex] ?? {}
    const entered = game.players.filter((p) => current[p.id] !== undefined).length
    const complete = isRoundComplete(current, game.players)
    const earlier = rounds.slice(0, currentIndex)

    return h.div.class("grid gap-6").children(
      // ---- This round -------------------------------------------------------
      Card(h).class("grid gap-4 p-4 sm:p-6").children(
        h.div.class("flex items-baseline justify-between").children(
          h.h2.class("text-xl font-bold").children(`Round ${currentIndex + 1}`),
          h.span.class("text-sm text-zinc-500 tabular-nums").children(`${entered}/${game.players.length} entered`)
        ),
        h.ul.class("grid gap-2").children(
          game.players.map((p) => {
            const s = ranks.get(p.id)
            return h.li.key(p.id).children(
              h.label.class("flex items-center gap-3 rounded-xl bg-black/[.03] dark:bg-white/[.03] py-2 pr-2 pl-4").children(
                h.span.class("grid min-w-0 flex-1").children(
                  h.span.class("truncate text-lg font-semibold").children(p.name),
                  h.span.class("text-sm text-zinc-500 tabular-nums").children(
                    s === undefined ? "" : `${medal(s.rank)} · ${s.total} total`
                  )
                ),
                scoreInput(h)
                  .class("h-14 w-28 text-2xl")
                  .attr("aria-label", `${p.name}, round ${currentIndex + 1}`)
                  .value(current[p.id] === undefined ? "" : String(current[p.id]))
                  .on("input", ({ value }) =>
                    RoundsSheetMessage.EnteredScore({ round: currentIndex, playerId: p.id, value })
                  )
              )
            )
          })
        ),
        h.div.class("grid gap-2").children(
          Button(h, entered > 0 ? "primary" : "secondary")
            .class("min-h-14 w-full text-base")
            .disabled(entered === 0)
            .on("click", RoundsSheetMessage.ClickedNextRound())
            .children("Next round →"),
          !complete && entered > 0 &&
            h.p.class("text-center text-xs text-zinc-500").children("Empty boxes count as 0.")
        )
      ),

      // ---- Earlier rounds: to fix mistakes ----------------------------------
      earlier.length > 0 &&
        h.section.class("grid gap-2").children(
          h.h2.class("px-1 text-xs font-semibold tracking-widest text-zinc-500 uppercase").children("Earlier rounds"),
          // `table-fixed` + `w-full`: columns share the width, nothing scrolls.
          h.div.class("rounded-2xl bg-white/60 dark:bg-zinc-900/60 ring-1 ring-black/10 dark:ring-white/10").children(
            h.table.class("w-full table-fixed border-collapse text-sm").children(
              h.thead.children(
                h.tr.class("border-b border-black/10 dark:border-white/10").children(
                  h.th.class("w-11 px-1 py-2 text-xs text-zinc-500").children("#"),
                  game.players.map((p) =>
                    h.th.key(p.id).class("truncate px-0.5 py-2 text-center text-xs font-semibold sm:text-sm").children(p.name)
                  )
                )
              ),
              h.tbody.children(
                earlier.map((round, r) =>
                  h.tr.key(String(r)).class("border-b border-black/5 dark:border-white/5").children(
                    // Tap the round number to remove the round.
                    h.th.class("px-1").children(
                      h.button
                        .attr("type", "button")
                        .attr("aria-label", `Remove round ${r + 1}`)
                        .attr("title", "Remove round")
                        .class(
                          "group grid h-11 w-full cursor-pointer place-items-center rounded-lg text-zinc-500 tabular-nums",
                          "hover:bg-black/5 dark:hover:bg-white/5 hover:text-red-700 dark:hover:text-red-300"
                        )
                        .on("click", RoundsSheetMessage.ClickedRemoveRound({ round: r }))
                        .children(
                          h.span.class("group-hover:hidden").children(String(r + 1)),
                          h.span.class("hidden group-hover:inline").children("✕")
                        )
                    ),
                    game.players.map((p) =>
                      h.td.key(p.id).class("px-0.5 py-1").children(
                        scoreInput(h)
                          .class("h-11 w-full min-w-0 bg-transparent text-base ring-0 focus:bg-zinc-50 dark:focus:bg-zinc-950")
                          .attr("aria-label", `${p.name}, round ${r + 1}`)
                          .value(round[p.id] === undefined ? "" : String(round[p.id]))
                          .on("input", ({ value }) => RoundsSheetMessage.EnteredScore({ round: r, playerId: p.id, value }))
                      )
                    )
                  )
                )
              )
            )
          )
        )
    )
  }
})
