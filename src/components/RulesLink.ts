import type { Html } from "effect/ui/html"
import type { PresetId } from "../domain/Game.ts"
import { AppRoute } from "../routes.ts"
import { Emoji } from "./Emoji.ts"
import { buttonClass } from "./Ui.ts"

// "📃 Rules" for a game type. Pages put it top right, on the breadcrumb's line.
export const RulesLink = <M>(h: Html.H<M>, preset: PresetId) =>
  h.a
    .class(buttonClass("ghost"), "min-h-9 shrink-0 px-2 py-1 text-xs")
    .attr("href", AppRoute.Rules.href({ params: { preset } }))
    .children(Emoji(h, "📃"), "Rules")

