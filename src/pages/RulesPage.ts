import type { Html } from "effect/ui/html"
import { Breadcrumb } from "../components/Breadcrumb.ts"
import { Emoji } from "../components/Emoji.ts"
import { buttonClass, Card } from "../components/Ui.ts"
import { playersRange } from "../games/Player.ts"
import { type GameId, gameTypeById } from "../games/registry.ts"
import type { RulesSection } from "../games/Rules.ts"
import { AppRoute } from "../routes.ts"

// A game's rules, as a reminder at the table. A plain view function: it has
// no state. Its title is set in App's `head`.

const section = <M>(h: Html.H<M>, s: RulesSection) =>
  h.section
    .key(s.title)
    .class("grid gap-3")
    .children(
      h.h2.class("text-3xl font-light tracking-tight lowercase").children(s.title),
      // Explanation first, then the steps, then the points table.
      s.text?.map((p, i) => h.p.key(String(i)).class("text-zinc-700 dark:text-zinc-300").children(p)),
      s.steps !== undefined &&
        h.ol
          .class("grid list-decimal gap-1.5 pl-6 marker:font-semibold marker:text-zinc-500")
          .children(s.steps.map((step, i) => h.li.key(String(i)).class("pl-1").children(step))),
      s.table !== undefined &&
        h.div
          .class("brutal-sm overflow-hidden bg-white dark:bg-zinc-900")
          .children(
            h.table
              .class("w-full border-collapse text-sm")
              .children(
                h.thead.children(
                  h.tr
                    .class("border-b-2 border-[var(--ink)] bg-pop text-zinc-950")
                    .children(
                      h.th.class("px-3 py-2 text-left font-semibold").children(s.table.head[0]),
                      h.th.class("px-3 py-2 text-right font-semibold").children(s.table.head[1])
                    )
                ),
                h.tbody.children(
                  s.table.rows.map(([what, points], i) =>
                    h.tr
                      .key(String(i))
                      .class("border-b border-black/5 last:border-0 dark:border-white/5")
                      .children(
                        h.td.class("px-3 py-2").children(what),
                        h.td.class("px-3 py-2 text-right font-semibold tabular-nums").children(points)
                      )
                  )
                )
              )
          ),
      s.app !== undefined &&
        h.p
          .class("flex gap-2 rounded-[4px] border-l-4 border-[var(--color-hot)] bg-pop/30 px-3 py-2 text-sm")
          .children(h.strong.class("shrink-0").children("In the app:"), h.span(s.app))
    )

export const RulesIntro = <M>(h: Html.H<M>, id: GameId) =>
  h.p.class("text-lg text-zinc-600 dark:text-zinc-400").children(gameTypeById(id).rules.intro)

// The rules below the title and intro: shared by the rules page and the
// rules dialog on the score sheet.
export const RulesBody = <M>(h: Html.H<M>, id: GameId) => {
  const gameType = gameTypeById(id)
  const rules = gameType.rules
  const players = playersRange(gameType.players)
  return [
    Card(h)
      .class("grid gap-2 p-4 sm:grid-cols-2 sm:p-5")
      .children(
        h.p.children(
          h.strong("Players: "),
          rules.playersNote === undefined ? players : `${players}, ${rules.playersNote}`
        ),
        h.p.children(h.strong("You need: "), rules.needs)
      ),
    ...rules.sections.map((s) => section(h, s))
  ]
}

export const RulesPage = <M>(h: Html.H<M>, id: GameId) => {
  const gameType = gameTypeById(id)
  return h.div.class("mx-auto grid max-w-3xl gap-8").children(
    h.div
      .class("grid gap-2")
      .children(
        Breadcrumb(h, "Rules", [{ label: gameType.title, href: AppRoute.NewGame.href({ search: { game: id } }) }]),
        h.h1
          .class("flex items-center gap-3 text-5xl font-light tracking-tight lowercase sm:text-7xl")
          .children(Emoji(h, gameType.icon), gameType.title),
        RulesIntro(h, id)
      ),
    ...RulesBody(h, id),
    h.a
      .class(buttonClass("primary"), "justify-self-start")
      .attr("href", AppRoute.NewGame.href({ search: { game: id } }))
      .children(`Start a game of ${gameType.title} →`)
  )
}
