import { Schema } from "effect"
import { Head, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Button, buttonClass, Card, Chip, medal } from "../components/Ui.ts"
import { catalog, type Entry } from "../catalog.ts"
import { gameTypeOfGame, hasOwnTitle, standings } from "../games/Game.ts"
import { playersLabel } from "../games/Player.ts"
import { RulesButton } from "../components/RulesButton.ts"
import { Store } from "../state/GameStore.ts"
import { StarId, Starred, toggle } from "../state/Starred.ts"
import { AppRoute } from "../routes.ts"
import { Emoji } from "../components/Emoji.ts"
import { PastGameCard, pastGamesGrid } from "./games/PastGameCard.ts"

const RECENT = 4

const HomeMessage = UiSchema.TaggedEnum({
  ClickedDiscard: {},
  ConfirmedDiscard: {},
  ClickedCancel: {},
  ToggledStar: { id: StarId }
})

export const Home = Html.component({
  name: "Home",
  model: Schema.Struct({ confirming: Schema.NullOr(Schema.Literals(["discard"])) }),
  message: HomeMessage,
  reads: { state: Store, starred: Starred }
}).make({
  init: () => ({ confirming: null }),
  update: {
    ClickedDiscard: ($) => $.evolve({ confirming: "discard" }),
    ConfirmedDiscard: ($) => $.evolve({ confirming: null }).run(Store.set({ _tag: "DiscardGame" })),
    ClickedCancel: ($) => $.evolve({ confirming: null }),
    ToggledStar: ($, { id }) => $.run(Starred.set(toggle($.reads.starred, id)))
  },
  head: () => [Head.title("Games")],
  view: (h, model) => {
    const { current, history } = h.reads.state
    const starred = h.reads.starred

    const items = catalog
    const card = (item: Entry, key: string) => {
      const isStarred = starred.includes(item.id)
      const hasFooter = item.players !== null || item.rules !== null
      return h.li
        .key(key)
        .class("@container relative")
        .children(
          h.a
            .class(
              "brutal grid h-full content-start gap-1 bg-white p-3 sm:p-4 dark:bg-zinc-900",
              hasFooter && "pb-12 sm:pb-12",
              "hover:bg-pop hover:text-zinc-950"
            )
            .attr("href", item.href())
            .children(
              h.span.class("text-2xl").children(Emoji(h, item.icon)),
              h.span.class("text-sm leading-tight font-semibold sm:text-base").children(item.title),
              h.span.class("text-sm opacity-70").children(item.description)
            ),
          h.button
            .attr("type", "button")
            .attr("aria-pressed", isStarred ? "true" : "false")
            .attr("aria-label", isStarred ? `Unstar ${item.title}` : `Star ${item.title}`)
            .class(
              "absolute top-1.5 right-1.5 grid size-10 cursor-pointer place-items-center rounded-[4px] text-xl transition active:scale-90",
              isStarred
                ? "text-amber-600 dark:text-amber-400 hover:bg-amber-400/10"
                : "text-zinc-400 dark:text-zinc-600 hover:bg-black/5 dark:hover:bg-white/5 hover:text-zinc-700 dark:hover:text-zinc-300"
            )
            .on("click", HomeMessage.ToggledStar({ id: item.id }))
            .children(isStarred ? "★" : "☆"),
          hasFooter &&
            h.div
              .class(
                "pointer-events-none absolute right-1.5 bottom-2 left-3 flex items-center justify-between gap-2 sm:left-4"
              )
              .children(
                h.span
                  .class("text-xs font-semibold whitespace-nowrap text-zinc-500")
                  .children(item.players === null ? "" : playersLabel(item.players)),
                item.rules !== null &&
                  RulesButton(h, { key: `rules-${key}`, props: { game: item.rules, compact: true } })
              )
        )
    }
    const starredItems = starred.flatMap((id) => items.filter((item) => item.id === id))
    const grid = "grid grid-cols-2 gap-3 lg:grid-cols-3"

    return h.div.class("grid gap-10").children(
      h.section
        .class("grid gap-2")
        .children(
          h.h1
            .class("text-5xl font-light tracking-tight break-words sm:text-7xl lowercase")
            .children("Keep score. Skip the math."),
          h.p
            .class("text-zinc-600 dark:text-zinc-400")
            .children("Add players, enter points per round, and let the totals add themselves up.")
        ),

      current === null
        ? Card(h)
            .class("grid justify-items-start gap-1 py-5")
            .children(
              h.p.class("text-3xl font-light tracking-tight lowercase").children("No game in progress"),
              h.p.class("text-zinc-600 dark:text-zinc-400").children("Pick a game below to start one.")
            )
        : Card(h)
            .class("grid gap-5 ring-red-500/30")
            .children(
              h.div.class("flex flex-wrap items-start justify-between gap-3").children(
                h.div.class("grid gap-2").children(
                  h.p.class("text-xl font-light text-red-600 dark:text-red-400 lowercase").children("in progress"),
                  h.h2.class("text-3xl font-light tracking-tight").children(current.title),
                  hasOwnTitle(current) &&
                    Chip(h)
                      .class("justify-self-start")
                      .children(Emoji(h, gameTypeOfGame(current).icon), gameTypeOfGame(current).title)
                ),
                h.div
                  .class("flex gap-2")
                  .children(
                    model.confirming === "discard"
                      ? [
                          Button(h, "ghost").on("click", HomeMessage.ClickedCancel()).children("Keep it"),
                          Button(h, "danger").on("click", HomeMessage.ConfirmedDiscard()).children("Yes, discard")
                        ]
                      : Button(h, "ghost").on("click", HomeMessage.ClickedDiscard()).children("Discard"),
                    h.a.class(buttonClass("primary")).attr("href", AppRoute.Play.href()).children("Continue →")
                  )
              ),
              h.ol.class("grid gap-2 sm:grid-cols-2 lg:grid-cols-4").children(
                standings(current).map((s) =>
                  h.li
                    .key(s.player.id)
                    .class(
                      "flex items-center justify-between gap-3 rounded-[4px] border-2 border-[var(--ink)] px-4 py-3"
                    )
                    .children(
                      h.span.class("truncate").children(medal(h, s.rank), " ", s.player.name),
                      h.span.class("font-bold tabular-nums").children(String(s.total))
                    )
                )
              )
            ),

      h.section
        .class("grid gap-4")
        .children(
          h.h2.class("text-4xl font-light tracking-tight sm:text-5xl lowercase").children("Start a game"),
          starredItems.length > 0 &&
            h.div
              .class("grid gap-3")
              .children(
                h.h3
                  .class("text-3xl font-light tracking-tight text-amber-600 dark:text-amber-400 lowercase")
                  .children("★ Starred"),
                h.ul.class(grid).children(starredItems.map((item) => card(item, `starred-${item.id}`)))
              ),
          h.div
            .class("grid gap-3")
            .children(
              h.h3.class("text-3xl font-light tracking-tight text-zinc-500 lowercase").children("All games"),
              starredItems.length === 0 &&
                h.p.class("text-sm text-zinc-500").children("Tap ☆ to pin a game or tool to the top."),
              h.ul.class(grid).children(items.map((item) => card(item, item.id)))
            )
        ),

      h.section.class("grid gap-4").children(
        h.div.class("flex items-center justify-between gap-3").children(
          h.h2.class("text-4xl font-light tracking-tight sm:text-5xl lowercase").children("Past games"),
          history.length > 0 &&
            h.a
              .class(buttonClass("ghost"))
              .attr("href", AppRoute.History.href())
              .children(history.length > RECENT ? `All ${history.length} →` : "All →")
        ),
        history.length === 0
          ? h.p.class("text-zinc-500").children("Finished games show up here.")
          : h.ul.class(pastGamesGrid).children(history.slice(0, RECENT).map((game) => PastGameCard(h, game)))
      )
    )
  }
})
