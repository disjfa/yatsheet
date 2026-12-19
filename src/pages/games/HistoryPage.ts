import { Schema } from "effect"
import { Head, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Breadcrumb } from "../../components/Breadcrumb.ts"
import { Button } from "../../components/Ui.ts"
import { Store } from "../../state/GameStore.ts"
import { PastGameCard, pastGamesGrid } from "./PastGameCard.ts"

const HistoryMessage = UiSchema.TaggedEnum({
  // Clearing asks first: the first click arms, the second confirms.
  ClickedClearHistory: {},
  ConfirmedClearHistory: {},
  ClickedCancel: {}
})

// Every finished game, newest first. Home shows only the latest four.
export const HistoryPage = Html.component({
  name: "HistoryPage",
  model: Schema.Struct({ confirmingClear: Schema.Boolean }),
  message: HistoryMessage,
  reads: { state: Store }
}).make({
  init: () => ({ confirmingClear: false }),
  update: {
    ClickedClearHistory: ($) => $.evolve({ confirmingClear: true }),
    ConfirmedClearHistory: ($) => $.evolve({ confirmingClear: false }).run(Store.set({ _tag: "ClearHistory" })),
    ClickedCancel: ($) => $.evolve({ confirmingClear: false })
  },
  head: () => [Head.title("Past games")],
  view: (h, model) => {
    const history = h.reads.state.history
    return h.div
      .class("grid gap-8")
      .children(
        h.div
          .class("flex flex-wrap items-end justify-between gap-4")
          .children(
            h.div
              .class("grid gap-2")
              .children(
                Breadcrumb(h, "Past games"),
                h.h1
                  .class("text-5xl font-light tracking-tight lowercase sm:text-7xl")
                  .children(`Past games (${history.length})`)
              ),
            history.length > 0 &&
              (model.confirmingClear
                ? h.div
                    .class("flex flex-wrap items-center gap-2")
                    .children(
                      h.span.class("text-sm text-zinc-600 dark:text-zinc-400").children("Delete all past games?"),
                      Button(h, "ghost").on("click", HistoryMessage.ClickedCancel()).children("Cancel"),
                      Button(h, "secondary")
                        .class("text-red-700 dark:text-red-300")
                        .on("click", HistoryMessage.ConfirmedClearHistory())
                        .children("Delete all")
                    )
                : Button(h, "ghost").on("click", HistoryMessage.ClickedClearHistory()).children("Clear history"))
          ),
        history.length === 0
          ? h.p.class("text-zinc-500").children("Finished games show up here.")
          : h.ul.class(pastGamesGrid).children(history.map((game) => PastGameCard(h, game)))
      )
  }
})
