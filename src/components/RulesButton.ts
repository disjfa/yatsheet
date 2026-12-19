import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { GameId, gameTypeById } from "../games/registry.ts"
import { RulesBody, RulesIntro } from "../pages/RulesPage.ts"
import { Emoji } from "./Emoji.ts"
import { Button } from "./Ui.ts"

const RulesMessage = UiSchema.TaggedEnum({
  Opened: {},
  Closed: {}
})

export const RulesButton = Html.component({
  name: "RulesButton",
  props: Schema.Struct({ game: GameId, compact: Schema.optional(Schema.Boolean) }),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: RulesMessage
}).make({
  init: () => ({ open: false }),
  update: {
    Opened: ($) => $.evolve({ open: true }),
    Closed: ($) => $.evolve({ open: false })
  },
  view: (h, model) => {
    const id = h.props.game
    const gameType = gameTypeById(id)
    return h.div.class("pointer-events-auto shrink-0").children(
      Button(h, "ghost")
        .class("min-h-9 px-2 py-1 text-xs")
        .attr("aria-haspopup", "dialog")
        .attr("aria-label", `${gameType.title} rules`)
        .on("click", RulesMessage.Opened())
        .children(Emoji(h, "📃"), h.span.class(h.props.compact === true && "hidden @[13rem]:inline").children("Rules")),
      h.dialog
        .modal(model.open)
        .attr("closedby", "any")
        .attr("aria-label", `${gameType.title} rules`)
        .on("cancel", RulesMessage.Closed())
        .on("close", RulesMessage.Closed())
        .class(
          "brutal m-auto max-h-[90dvh] w-[min(48rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain bg-white p-0 " +
            "text-left text-zinc-900 backdrop:bg-black/50 dark:bg-zinc-900 dark:text-zinc-100"
        )
        .children(
          h.div
            .class(
              "sticky top-0 z-10 flex items-center justify-between gap-3 border-b-2 border-[var(--ink)] bg-pop px-5 py-3 text-zinc-950"
            )
            .children(
              h.h2
                .class("flex items-center gap-2 text-2xl font-light tracking-tight lowercase")
                .children(Emoji(h, gameType.icon), `${gameType.title} rules`),
              Button(h, "ghost")
                .class(
                  "min-h-9 px-3 py-1 text-zinc-950 hover:text-zinc-950 dark:text-zinc-950 dark:hover:text-zinc-950"
                )
                .on("click", RulesMessage.Closed())
                .children("Close ✕")
            ),
          h.div.class("grid gap-8 p-5 sm:p-6").children(RulesIntro(h, id), ...RulesBody(h, id))
        )
    )
  }
})
