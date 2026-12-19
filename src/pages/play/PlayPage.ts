import { Schema } from "effect"
import { Command, Head, Router, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { keepScreenOn } from "../../platform/KeepScreenOn.ts"
import { Button, buttonClass, Card, Chip, medal } from "../../components/Ui.ts"
import { gameTypeOfGame, hasOwnTitle, isOver, overReason, standings } from "../../games/Game.ts"
import { Store } from "../../state/GameStore.ts"
import { AppRoute } from "../../routes.ts"
import { ScoreSheet } from "./sheets.ts"
import { Emoji } from "../../components/Emoji.ts"
import { Breadcrumb } from "../../components/Breadcrumb.ts"
import { RulesButton } from "../../components/RulesButton.ts"
import { PageHeader } from "../../components/PageHeader.ts"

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
    ClickedFinish: ($) => {
      const game = $.reads.state.current
      if (game === null) return $.model
      if (!isOver(game)) return $.evolve({ confirmingFinish: true })
      return $.run(Store.set({ _tag: "FinishGame" })).run(
        Navigation.Result.push({ params: { id: game.id } }).pipe(Command.asNoop)
      )
    },
    ConfirmedFinish: ($) => {
      const game = $.reads.state.current
      if (game === null) return $.model
      return $.evolve({ confirmingFinish: false })
        .run(Store.set({ _tag: "FinishGame" }))
        .run(Navigation.Result.push({ params: { id: game.id } }).pipe(Command.asNoop))
    },
    ClickedCancel: ($) => $.evolve({ confirmingFinish: false })
  },
  subscriptions: () => [keepScreenOn],
  head: () => [Head.title("Score sheet")],
  view: (h, model) => {
    const game = h.reads.state.current
    if (game === null) {
      return h.div.class("grid gap-6").children(
        Breadcrumb(h, "Current game"),
        Card(h)
          .class("mx-auto grid max-w-md justify-items-center gap-4 py-12 text-center")
          .children(
            h.p.class("text-5xl").children(Emoji(h, "🎲")),
            h.h1.class("title-section").children("No game in progress"),
            h.a.class(buttonClass("primary")).attr("href", AppRoute.NewGame.href()).children("+ New game")
          )
      )
    }
    const over = isOver(game)
    const ownStandings = gameTypeOfGame(game).ownStandings === true
    return h.div.class("grid gap-6").children(
      PageHeader(h, {
        title: game.title,
        ownTitle: true,
        aside: RulesButton(h, { key: "rules", props: { game: game.sheet._tag } }),
        below:
          hasOwnTitle(game) &&
          Chip(h)
            .class("justify-self-start")
            .children(Emoji(h, gameTypeOfGame(game).icon), gameTypeOfGame(game).title)
      }),
      over &&
        h.div
          .attr("role", "status")
          .class("brutal flex flex-wrap items-center justify-between gap-3 bg-pop px-5 py-4 text-zinc-950")
          .children(
            h.p.children(h.strong("Game over! "), overReason(game)),
            Button(h, "primary").on("click", PlayMessage.ConfirmedFinish()).children("See results →")
          ),
      h.div.class("grid items-start gap-6", !ownStandings && "lg:grid-cols-[1fr_240px]").children(
        h.div.class("grid gap-6").children(
          ScoreSheet(h, game.sheet._tag),
          model.confirmingFinish
            ? h.div
                .class("flex flex-wrap items-center gap-2")
                .children(
                  h.span.class("caption").children("Finish now and save the result?"),
                  Button(h, "ghost").on("click", PlayMessage.ClickedCancel()).children("Keep playing"),
                  Button(h, "primary").on("click", PlayMessage.ConfirmedFinish()).children("Finish")
                )
            : Button(h, over ? "primary" : "secondary")
                .class("justify-self-start")
                .on("click", PlayMessage.ClickedFinish())
                .children(Emoji(h, "🏁"), "Finish game")
        ),
        !ownStandings &&
          Card(h)
            .class("grid gap-3 p-5 lg:sticky lg:top-24")
            .children(
              h.h2.class("title-card").children("Leaderboard"),
              h.ol.class("grid gap-1").children(
                standings(game).map((s) =>
                  h.li
                    .key(s.player.id)
                    .class(
                      "flex items-center justify-between gap-3 rounded-[4px] border-2 border-transparent px-3 py-2",
                      s.rank === 1 ? "border-[var(--ink)] bg-pop text-zinc-950" : "border-black/10 dark:border-white/10"
                    )
                    .children(
                      h.span.class("truncate").children(medal(h, s.rank), " ", s.player.name),
                      h.span.class("font-bold tabular-nums").children(String(s.total))
                    )
                )
              )
            )
      )
    )
  }
})
