import { Schema } from "effect"
import { Command, Head, Router, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { keepScreenOn } from "../../components/KeepScreenOn.ts"
import { Button, buttonClass, Card, Chip, medal } from "../../components/Ui.ts"
import { isOver, presetOf, standings } from "../../domain/Game.ts"
import { Store } from "../../games/GameStore.ts"
import { AppRoute } from "../../routes.ts"
import { RoundsSheet } from "./RoundsSheet.ts"
import { YahtzeeSheet } from "./YahtzeeSheet.ts"

const Navigation = Router.navigable(AppRoute)

const PlayMessage = UiSchema.TaggedEnum({
  ClickedFinish: {},
  ConfirmedFinish: {},
  ClickedCancel: {}
})

export const PlayPage = Html.component({
  name: "PlayPage",
  model: Schema.Struct({ confirmingFinish: Schema.Boolean }),
  message: PlayMessage,
  reads: { state: Store }
}).make({
  init: () => ({ confirmingFinish: false }),
  update: {
    // When the game isn't over yet, ask first.
    ClickedFinish: ($) => {
      const game = $.reads.state.current
      if (game === null) return $.model
      if (!isOver(game)) return $.evolve({ confirmingFinish: true })
      return $.run(Store.set({ _tag: "FinishGame" }))
        .run(Navigation.Result.push({ params: { id: game.id } }).pipe(Command.asNoop))
    },
    // Save the game to history, then show its results.
    ConfirmedFinish: ($) => {
      const game = $.reads.state.current
      if (game === null) return $.model
      return $.evolve({ confirmingFinish: false })
        .run(Store.set({ _tag: "FinishGame" }))
        .run(Navigation.Result.push({ params: { id: game.id } }).pipe(Command.asNoop))
    },
    ClickedCancel: ($) => $.evolve({ confirmingFinish: false })
  },
  // Keep the phone's screen on while a game is open.
  subscriptions: () => [keepScreenOn],
  // `head` sees the Model and props, not `reads`, so the title stays generic.
  head: () => [Head.title("Score sheet")],
  view: (h, model) => {
    const game = h.reads.state.current
    if (game === null) {
      return Card(h).class("mx-auto grid max-w-md justify-items-center gap-4 py-12 text-center").children(
        h.p.class("text-5xl").children("🎲"),
        h.h1.class("text-xl font-bold").children("No game in progress"),
        h.a.class(buttonClass("primary")).attr("href", AppRoute.NewGame.href()).children("+ New game")
      )
    }
    const over = isOver(game)
    return h.div.class("grid gap-6").children(
      h.div.class("flex flex-wrap items-end justify-between gap-4").children(
        h.div.class("grid gap-2").children(
          h.h1.class("text-2xl font-black tracking-tight sm:text-3xl").children(game.title),
          Chip(h).class("justify-self-start").children(`${presetOf(game).icon} ${presetOf(game).title}`)
        ),
        model.confirmingFinish
          ? h.div.class("flex flex-wrap items-center gap-2").children(
            h.span.class("text-sm text-zinc-600 dark:text-zinc-400").children("Finish now and save the result?"),
            Button(h, "ghost").on("click", PlayMessage.ClickedCancel()).children("Keep playing"),
            Button(h, "primary").on("click", PlayMessage.ConfirmedFinish()).children("Finish")
          )
          : Button(h, over ? "primary" : "secondary").on("click", PlayMessage.ClickedFinish()).children("🏁 Finish game")
      ),
      over &&
        h.div
          .attr("role", "status")
          .class("flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-red-600/15 px-5 py-4 ring-1 ring-red-500/40")
          .children(
            h.p.children(h.strong("Game over! "), "Every scorecard is full."),
            Button(h, "primary").on("click", PlayMessage.ConfirmedFinish()).children("See results →")
          ),
      h.div.class("grid items-start gap-6 lg:grid-cols-[1fr_240px]").children(
        // The sheet for this kind of game. Each one is a component that reads
        // the store itself.
        game.sheet._tag === "Rounds" ? RoundsSheet(h, { key: "rounds" }) : YahtzeeSheet(h, { key: "yahtzee" }),
        Card(h).class("grid gap-3 p-5 lg:sticky lg:top-24").children(
          h.h2.class("text-xs font-semibold tracking-widest text-zinc-500 uppercase").children("Leaderboard"),
          h.ol.class("grid gap-1").children(
            standings(game).map((s) =>
              h.li
                .key(s.player.id)
                .class(
                  "flex items-center justify-between gap-3 rounded-lg px-3 py-2",
                  s.rank === 1 ? "bg-red-600/15" : "bg-black/[.03] dark:bg-white/[.03]"
                )
                .children(
                  h.span.class("truncate").children(`${medal(s.rank)} ${s.player.name}`),
                  h.span.class("font-bold tabular-nums").children(String(s.total))
                )
            )
          )
        )
      )
    )
  }
})

