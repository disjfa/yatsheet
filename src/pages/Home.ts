import { Schema } from "effect"
import { Head, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Button, buttonClass, Card, Chip, formatDate, medal } from "../components/Ui.ts"
import { type Preset, PresetId, presetOf, presets, standings } from "../domain/Game.ts"
import { Store } from "../games/GameStore.ts"
import { Starred, toggle } from "../games/Starred.ts"
import { AppRoute } from "../routes.ts"

const HomeMessage = UiSchema.TaggedEnum({
  // Destructive buttons ask first: the first click arms, the second confirms.
  ClickedDiscard: {},
  ConfirmedDiscard: {},
  ClickedClearHistory: {},
  ConfirmedClearHistory: {},
  ClickedCancel: {},
  ToggledStar: { preset: PresetId }
})

export const Home = Html.component({
  name: "Home",
  model: Schema.Struct({ confirming: Schema.NullOr(Schema.Literals(["discard", "clear"])) }),
  message: HomeMessage,
  // Read the saved state and the starred game types. No copy goes into the Model.
  reads: { state: Store, starred: Starred }
}).make({
  init: () => ({ confirming: null }),
  update: {
    ClickedDiscard: ($) => $.evolve({ confirming: "discard" }),
    ConfirmedDiscard: ($) => $.evolve({ confirming: null }).run(Store.set({ _tag: "DiscardGame" })),
    ClickedClearHistory: ($) => $.evolve({ confirming: "clear" }),
    ConfirmedClearHistory: ($) => $.evolve({ confirming: null }).run(Store.set({ _tag: "ClearHistory" })),
    ClickedCancel: ($) => $.evolve({ confirming: null }),
    ToggledStar: ($, { preset }) => $.run(Starred.set(toggle($.reads.starred, preset)))
  },
  head: () => [Head.title("Games")],
  view: (h, model) => {
    const { current, history } = h.reads.state
    const starred = h.reads.starred

    // One game type: a link that opens New game with it preselected, and a
    // star button beside it (a button can't sit inside a link).
    const presetCard = (p: Preset, key: string) => {
      const isStarred = starred.includes(p.id)
      return h.li.key(key).class("relative").children(
        h.a
          .class(
            "grid h-full content-start gap-1 rounded-2xl bg-white/60 dark:bg-zinc-900/60 p-3 pr-10 ring-1 ring-black/10 dark:ring-white/10 transition sm:p-4 sm:pr-12",
            "hover:bg-white dark:hover:bg-zinc-900 hover:ring-red-500/40 active:scale-[.98]"
          )
          .attr("href", AppRoute.NewGame.href({ search: { preset: p.id } }))
          .children(
            h.span.class("text-2xl").children(p.icon),
            h.span.class("text-sm leading-tight font-semibold sm:text-base").children(p.title),
            h.span.class("text-sm text-zinc-600 dark:text-zinc-400").children(p.description)
          ),
        h.button
          .attr("type", "button")
          .attr("aria-pressed", isStarred ? "true" : "false")
          .attr("aria-label", isStarred ? `Unstar ${p.title}` : `Star ${p.title}`)
          .class(
            "absolute top-1.5 right-1.5 grid size-10 cursor-pointer place-items-center rounded-lg text-xl transition active:scale-90",
            isStarred ? "text-amber-600 dark:text-amber-400 hover:bg-amber-400/10" : "text-zinc-400 dark:text-zinc-600 hover:bg-black/5 dark:hover:bg-white/5 hover:text-zinc-700 dark:hover:text-zinc-300"
          )
          .on("click", HomeMessage.ToggledStar({ preset: p.id }))
          .children(isStarred ? "★" : "☆")
      )
    }
    const starredPresets = starred.flatMap((id) => presets.filter((p) => p.id === id))
    const grid = "grid gap-2 sm:grid-cols-2 sm:gap-3"

    return h.div.class("grid gap-10").children(
      h.section.class("grid gap-2").children(
        h.h1.class("text-2xl font-black tracking-tight sm:text-4xl").children("Keep score. Skip the math."),
        h.p.class("text-zinc-600 dark:text-zinc-400").children("Add players, enter points per round, and let the totals add themselves up.")
      ),

      // ---- The game in progress -------------------------------------------
      current === null
        ? Card(h).class("grid justify-items-start gap-1 py-5").children(
          h.p.class("text-lg font-semibold").children("No game in progress"),
          h.p.class("text-zinc-600 dark:text-zinc-400").children("Pick a game below to start one.")
        )
        : Card(h).class("grid gap-5 ring-red-500/30").children(
          h.div.class("flex flex-wrap items-start justify-between gap-3").children(
            h.div.class("grid gap-2").children(
              h.p.class("text-xs font-semibold tracking-widest text-red-600 dark:text-red-400 uppercase").children("In progress"),
              h.h2.class("text-2xl font-bold").children(current.title),
              Chip(h).class("justify-self-start").children(`${presetOf(current).icon} ${presetOf(current).title}`)
            ),
            h.div.class("flex gap-2").children(
              model.confirming === "discard"
                ? [
                  Button(h, "ghost").on("click", HomeMessage.ClickedCancel()).children("Keep it"),
                  Button(h, "secondary").class("text-red-700 dark:text-red-300").on("click", HomeMessage.ConfirmedDiscard()).children("Yes, discard")
                ]
                : Button(h, "ghost").on("click", HomeMessage.ClickedDiscard()).children("Discard"),
              h.a.class(buttonClass("primary")).attr("href", AppRoute.Play.href()).children("Continue →")
            )
          ),
          h.ol.class("grid gap-2 sm:grid-cols-2 lg:grid-cols-4").children(
            standings(current).map((s) =>
              h.li
                .key(s.player.id)
                .class("flex items-center justify-between gap-3 rounded-xl bg-black/5 dark:bg-white/5 px-4 py-3")
                .children(
                  h.span.class("truncate").children(`${medal(s.rank)} ${s.player.name}`),
                  h.span.class("font-bold tabular-nums").children(String(s.total))
                )
            )
          )
        ),

      // ---- Starred and all game types --------------------------------------
      h.section.class("grid gap-4").children(
        h.h2.class("text-xl font-bold").children("Start a game"),
        starredPresets.length > 0 &&
          h.div.class("grid gap-3").children(
            h.h3.class("text-sm font-semibold tracking-widest text-amber-600 dark:text-amber-400 uppercase").children("★ Starred"),
            // Keys are prefixed so a starred card and its copy below are separate rows.
            h.ul.class(grid).children(starredPresets.map((p) => presetCard(p, `starred-${p.id}`)))
          ),
        h.div.class("grid gap-3").children(
          h.h3.class("text-sm font-semibold tracking-widest text-zinc-500 uppercase").children("All games"),
          starredPresets.length === 0 &&
            h.p.class("text-sm text-zinc-500").children("Tap ☆ on a game to pin it to the top."),
          h.ul.class(grid).children(presets.map((p) => presetCard(p, p.id)))
        )
      ),

      // ---- Past games -----------------------------------------------------
      h.section.class("grid gap-4").children(
        h.div.class("flex items-center justify-between gap-3").children(
          h.h2.class("text-xl font-bold").children("Past games"),
          history.length > 0 &&
            (model.confirming === "clear"
              ? h.div.class("flex gap-2").children(
                Button(h, "ghost").on("click", HomeMessage.ClickedCancel()).children("Cancel"),
                Button(h, "secondary").class("text-red-700 dark:text-red-300").on("click", HomeMessage.ConfirmedClearHistory()).children(
                  "Delete all"
                )
              )
              : Button(h, "ghost").on("click", HomeMessage.ClickedClearHistory()).children("Clear history"))
        ),
        history.length === 0
          ? h.p.class("text-zinc-500").children("Finished games show up here.")
          : h.ul.class("grid gap-3 sm:grid-cols-2 lg:grid-cols-3").children(
            history.map((game) => {
              const winners = standings(game).filter((s) => s.rank === 1)
              return h.li.key(game.id).class("group relative").children(
                h.a
                  .class(
                    "grid h-full gap-3 rounded-2xl bg-white/60 dark:bg-zinc-900/60 p-5 ring-1 ring-black/10 dark:ring-white/10 transition hover:bg-white dark:hover:bg-zinc-900 hover:ring-red-500/40"
                  )
                  .attr("href", AppRoute.Result.href({ params: { id: game.id } }))
                  .children(
                    h.div.class("flex items-start justify-between gap-2").children(
                      h.h3.class("font-semibold").children(game.title),
                      h.span.class("shrink-0 text-xs text-zinc-500").children(
                        game.finishedAt === null ? "" : formatDate(game.finishedAt)
                      )
                    ),
                    h.p.class("text-sm").children(
                      "🏆 ",
                      h.strong.class("text-zinc-950 dark:text-white").children(winners.map((w) => w.player.name).join(" & ")),
                      h.span.class("text-zinc-600 dark:text-zinc-400").children(` · ${winners[0]?.total ?? 0} pts`)
                    ),
                    h.p.class("text-xs text-zinc-500").children(game.players.map((p) => p.name).join(", "))
                  ),
                // Opens New game filled in with this game, to add or remove players.
                // Always shown on phones (no hover there), on hover on desktop.
                h.a
                  .class(
                    buttonClass("ghost"),
                    "absolute right-2 bottom-2 px-3 text-xs sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                  )
                  .attr("href", AppRoute.NewGame.href({ search: { preset: presetOf(game).id, from: game.id } }))
                  .children("↻ Rematch")
              )
            })
          )
      )
    )
  }
})
