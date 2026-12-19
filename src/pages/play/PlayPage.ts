import { Schema } from "effect"
import { Command, Head, Router, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { keepScreenOn } from "../../components/KeepScreenOn.ts"
import { Button, buttonClass, Card, Chip, medal } from "../../components/Ui.ts"
import { hasOwnTitle, isOver, overReason, type PresetId, presetById, presetOf, standings } from "../../domain/Game.ts"
import { Store } from "../../games/GameStore.ts"
import { AppRoute } from "../../routes.ts"
import { CribbageSheet } from "./CribbageSheet.ts"
import { GinRummySheet } from "./GinRummySheet.ts"
import { OhHellSheet } from "./OhHellSheet.ts"
import { RoundsSheet } from "./RoundsSheet.ts"
import { YahtzeeSheet } from "./YahtzeeSheet.ts"
import { Emoji } from "../../components/Emoji.ts"
import { Breadcrumb } from "../../components/Breadcrumb.ts"
import { RulesBody, RulesIntro } from "../RulesPage.ts"

const Navigation = Router.navigable(AppRoute)

const PlayMessage = UiSchema.TaggedEnum({
  ClickedFinish: {},
  ConfirmedFinish: {},
  ClickedCancel: {},
  OpenedRules: {},
  ClosedRules: {}
})

// The game's rules over the sheet. Escape, a tap on the backdrop or Close
// shut it; the Model decides, so each sends ClosedRules.
const RulesDialog = (h: Html.H<typeof PlayMessage.Type>, presetId: PresetId, open: boolean) => {
  const preset = presetById(presetId)
  return h.dialog
    .modal(open)
    .attr("closedby", "any")
    .attr("aria-labelledby", "rules-title")
    .on("cancel", PlayMessage.ClosedRules())
    .on("close", PlayMessage.ClosedRules())
    .class(
      "brutal m-auto max-h-[90dvh] w-[min(48rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain bg-white p-0 " +
        "text-zinc-900 backdrop:bg-black/50 dark:bg-zinc-900 dark:text-zinc-100"
    )
    .children(
      h.div
        .class("sticky top-0 z-10 flex items-center justify-between gap-3 border-b-2 border-[var(--ink)] bg-pop px-5 py-3 text-zinc-950")
        .children(
          h.h2.attr("id", "rules-title").class("flex items-center gap-2 text-2xl font-light tracking-tight lowercase").children(
            Emoji(h, preset.icon),
            `${preset.title} rules`
          ),
          Button(h, "ghost")
            .class("min-h-9 px-3 py-1 text-zinc-950 hover:text-zinc-950 dark:text-zinc-950 dark:hover:text-zinc-950")
            .on("click", PlayMessage.ClosedRules())
            .children("Close ✕")
        ),
      h.div.class("grid gap-8 p-5 sm:p-6").children(RulesIntro(h, presetId), ...RulesBody(h, presetId))
    )
}

export const PlayPage = Html.component({
  name: "PlayPage",
  model: Schema.Struct({ confirmingFinish: Schema.Boolean, showingRules: Schema.Boolean }),
  message: PlayMessage,
  reads: { state: Store }
}).make({
  init: () => ({ confirmingFinish: false, showingRules: false }),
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
    ClickedCancel: ($) => $.evolve({ confirmingFinish: false }),
    // The rules open in a dialog, so checking one never leaves the game.
    OpenedRules: ($) => $.evolve({ showingRules: true }),
    ClosedRules: ($) => $.evolve({ showingRules: false })
  },
  // Keep the phone's screen on while a game is open.
  subscriptions: () => [keepScreenOn],
  // `head` sees the Model and props, not `reads`, so the title stays generic.
  head: () => [Head.title("Score sheet")],
  view: (h, model) => {
    const game = h.reads.state.current
    if (game === null) {
      return h.div.class("grid gap-6").children(
        Breadcrumb(h, "Current game"),
        Card(h).class("mx-auto grid max-w-md justify-items-center gap-4 py-12 text-center").children(
          h.p.class("text-5xl").children(Emoji(h, "🎲")),
          h.h1.class("text-4xl font-light tracking-tight sm:text-5xl lowercase").children("No game in progress"),
          h.a.class(buttonClass("primary")).attr("href", AppRoute.NewGame.href()).children("+ New game")
        )
      )
    }
    const over = isOver(game)
    return h.div.class("grid gap-6").children(
      h.div.class("grid gap-2").children(
        // Rules top right: check a rule mid-game without leaving the sheet.
        h.div.class("flex items-center justify-between gap-3").children(
          Breadcrumb(h, game.title),
          Button(h, "ghost")
            .class("min-h-9 shrink-0 px-2 py-1 text-xs")
            .attr("aria-haspopup", "dialog")
            .on("click", PlayMessage.OpenedRules())
            .children(Emoji(h, "📃"), "Rules")
        ),
        RulesDialog(h, presetOf(game).id, model.showingRules),
        h.h1.class("text-5xl font-light tracking-tight break-words sm:text-7xl").children(game.title),
        hasOwnTitle(game) &&
          Chip(h).class("justify-self-start").children(Emoji(h, presetOf(game).icon), presetOf(game).title)
      ),
      over &&
        h.div
          .attr("role", "status")
          .class("brutal flex flex-wrap items-center justify-between gap-3 bg-pop px-5 py-4 text-zinc-950")
          .children(
            h.p.children(h.strong("Game over! "), overReason(game)),
            Button(h, "primary").on("click", PlayMessage.ConfirmedFinish()).children("See results →")
          ),
      h.div.class("grid items-start gap-6 lg:grid-cols-[1fr_240px]").children(
        h.div.class("grid gap-6").children(
          // The sheet for this kind of game. Each one is a component that reads
          // the store itself.
          game.sheet._tag === "Rounds"
          ? RoundsSheet(h, { key: "rounds" })
          : game.sheet._tag === "Yahtzee"
          ? YahtzeeSheet(h, { key: "yahtzee" })
          : game.sheet._tag === "OhHell"
          ? OhHellSheet(h, { key: "ohhell" })
          : game.sheet._tag === "Cribbage"
          ? CribbageSheet(h, { key: "cribbage" })
          : GinRummySheet(h, { key: "gin" }),
          // Finishing comes after the scores, out of the way while playing.
          model.confirmingFinish
            ? h.div.class("flex flex-wrap items-center gap-2").children(
              h.span.class("text-sm text-zinc-600 dark:text-zinc-400").children("Finish now and save the result?"),
              Button(h, "ghost").on("click", PlayMessage.ClickedCancel()).children("Keep playing"),
              Button(h, "primary").on("click", PlayMessage.ConfirmedFinish()).children("Finish")
            )
            : Button(h, over ? "primary" : "secondary")
              .class("justify-self-start")
              .on("click", PlayMessage.ClickedFinish())
              .children(Emoji(h, "🏁"), "Finish game")
        ),
        Card(h).class("grid gap-3 p-5 lg:sticky lg:top-24").children(
          h.h2.class("text-3xl font-light tracking-tight lowercase").children("Leaderboard"),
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

