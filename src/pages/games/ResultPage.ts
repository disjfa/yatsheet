import { Schema } from "effect"
import { Command, Head, Router, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Button, buttonClass, Card, Chip, formatDate, medal } from "../../components/Ui.ts"
import { type Game, gameTypeOfGame, hasOwnTitle, standings } from "../../games/Game.ts"
import { Store } from "../../state/GameStore.ts"
import { AppRoute } from "../../routes.ts"
import { Emoji } from "../../components/Emoji.ts"
import { Breadcrumb } from "../../components/Breadcrumb.ts"

const Navigation = Router.navigable(AppRoute)

const ResultMessage = UiSchema.TaggedEnum({
  ClickedDelete: {},
  ConfirmedDelete: {},
  ClickedCancel: {}
})

const findGame = (state: { readonly history: ReadonlyArray<Game> }, id: string) =>
  state.history.find((g) => g.id === id)

// The podium's step heights, by place (1st is tallest).
const podiumHeight = ["h-36", "h-28", "h-20"]

export const ResultPage = Html.component({
  name: "ResultPage",
  props: Schema.Struct({ id: Schema.String }),
  model: Schema.Struct({ confirmingDelete: Schema.Boolean }),
  message: ResultMessage,
  reads: { state: Store }
}).make({
  init: () => ({ confirmingDelete: false }),
  update: {
    ClickedDelete: ($) => $.evolve({ confirmingDelete: true }),
    ConfirmedDelete: ($) =>
      $.run(Store.set({ _tag: "DeleteGame", gameId: $.props.id })).run(Navigation.Index.push().pipe(Command.asNoop)),
    ClickedCancel: ($) => $.evolve({ confirmingDelete: false })
  },
  head: () => [Head.title("Results")],
  view: (h, model) => {
    const game = findGame(h.reads.state, h.props.id)
    if (game === undefined) {
      return h.div.class("grid gap-6").children(
        Breadcrumb(h, "Game not found", [{ label: "Past games", href: AppRoute.History.href() }]),
        Card(h)
          .class("mx-auto grid max-w-md justify-items-center gap-4 py-12 text-center")
          .children(
            h.p.class("text-5xl").children(Emoji(h, "🤷")),
            h.h1
              .class("text-4xl font-light tracking-tight sm:text-5xl lowercase")
              .children("This game isn't saved here"),
            h.a.class(buttonClass("secondary")).attr("href", AppRoute.Index.href()).children("Back to games")
          )
      )
    }
    const ranked = standings(game)
    const winners = ranked.filter((s) => s.rank === 1)
    // Podium order: 2nd, 1st, 3rd.
    const podium = [ranked[1], ranked[0], ranked[2]].filter((s) => s !== undefined)
    const minutes =
      game.finishedAt === null ? null : Math.max(1, Math.round((game.finishedAt - game.startedAt) / 60000))

    return h.div.class("grid gap-8").children(
      // ---- Header ----------------------------------------------------------
      h.div.class("flex flex-wrap items-end justify-between gap-4").children(
        h.div.class("grid gap-2").children(
          Breadcrumb(h, game.title, [{ label: "Past games", href: AppRoute.History.href() }]),
          h.p
            .class("text-sm text-zinc-500")
            .children(
              game.finishedAt === null ? "" : formatDate(game.finishedAt),
              minutes !== null && ` · ${minutes} min`
            ),
          h.h1.class("text-5xl font-light tracking-tight break-words sm:text-7xl").children(game.title),
          hasOwnTitle(game) &&
            Chip(h)
              .class("justify-self-start")
              .children(Emoji(h, gameTypeOfGame(game).icon), gameTypeOfGame(game).title)
        ),
        h.div.class("flex flex-wrap gap-2").children(
          model.confirmingDelete
            ? [
                Button(h, "ghost").on("click", ResultMessage.ClickedCancel()).children("Keep"),
                Button(h, "secondary")
                  .class("text-red-700 dark:text-red-300")
                  .on("click", ResultMessage.ConfirmedDelete())
                  .children("Yes, delete")
              ]
            : Button(h, "ghost").on("click", ResultMessage.ClickedDelete()).children("Delete"),
          // Opens New game filled in with this game, to add or remove players.
          h.a
            .class(buttonClass("primary"))
            .attr("href", AppRoute.NewGame.href({ search: { game: game.sheet._tag, from: game.id } }))
            .children("↻ Rematch")
        )
      ),

      // ---- Winner and podium ---------------------------------------------
      Card(h)
        .class("grid justify-items-center gap-6 px-4 py-8 text-center sm:py-10")
        .children(
          h.div
            .class("grid gap-1")
            .children(
              h.p.class("text-5xl").children(Emoji(h, "🏆")),
              h.p
                .class("text-6xl font-light tracking-tight break-words")
                .children(winners.map((w) => w.player.name).join(" & ")),
              h.p
                .class("text-zinc-600 dark:text-zinc-400")
                .children(
                  winners.length > 1
                    ? `Shared win with ${winners[0]!.total} points`
                    : `wins with ${winners[0]?.total ?? 0} points`
                )
            ),
          game.players.length > 1 &&
            h.ol.class("flex w-full max-w-md items-end justify-center gap-2 sm:gap-3").children(
              podium.map((s) =>
                h.li
                  .key(s.player.id)
                  .class("grid min-w-0 flex-1 justify-items-center gap-2")
                  .children(
                    h.span.class("w-full truncate text-center text-sm font-semibold").children(s.player.name),
                    h.div
                      .class(
                        "grid w-full place-items-center rounded-t-[4px] border-2 border-b-0 border-[var(--ink)] text-2xl font-black tabular-nums",
                        podiumHeight[s.rank - 1] ?? "h-16",
                        s.rank === 1
                          ? "bg-hot text-zinc-950"
                          : s.rank === 2
                            ? "bg-pop text-zinc-950"
                            : "bg-white text-zinc-950"
                      )
                      .children(h.span(medal(h, s.rank)), h.span.class("text-lg").children(String(s.total)))
                  )
              )
            )
        ),

      // ---- Full standings and breakdown ----------------------------------
      h.div.class("grid items-start gap-6 lg:grid-cols-2").children(
        Card(h)
          .class("grid gap-3 p-5")
          .children(
            h.h2.class("text-3xl font-light tracking-tight lowercase").children("Final standings"),
            h.ol.class("grid gap-1").children(
              ranked.map((s) =>
                h.li
                  .key(s.player.id)
                  .class("flex items-center justify-between gap-3 rounded-[4px] border-2 border-[var(--ink)] px-3 py-2")
                  .children(
                    h.span.class("truncate").children(medal(h, s.rank), " ", s.player.name),
                    h.span.class("font-bold tabular-nums").children(String(s.total))
                  )
              )
            )
          ),
        Card(h)
          .class("grid gap-3 p-4 sm:p-5")
          .children(
            h.h2.class("text-3xl font-light tracking-tight lowercase").children("Breakdown"),
            breakdown(h, game)
          )
      )
    )
  }
})

// A read-only summary of the sheet: points per round, or the Yahtzee sums.
// Labels are unique, so they double as row keys.
const breakdown = <M>(h: Html.H<M>, game: Game) => {
  const th = "truncate px-1 py-1.5 text-right font-semibold"
  const td = "px-1 py-1.5 text-right tabular-nums"
  // How the totals came about, as the game type tells it.
  const rows = gameTypeOfGame(game).breakdown(game.sheet, game.players)
  return h.table.class("w-full table-fixed text-sm").children(
    h.thead.children(
      h.tr.class("border-b-2 border-[var(--ink)] text-zinc-600 dark:text-zinc-400").children(
        h.th.class(th, "text-left"),
        game.players.map((p) => h.th.key(p.id).class(th).children(p.name))
      )
    ),
    h.tbody.children(
      rows.map((row) =>
        h.tr
          .key(row.label)
          .class("border-b border-black/5 dark:border-white/5")
          .children(
            h.th.class(td, "text-left font-normal text-zinc-600 dark:text-zinc-400").children(row.label),
            row.values.map((v, i) => h.td.key(String(i)).class(td).children(v))
          )
      )
    ),
    h.tfoot.children(
      h.tr.children(
        h.th.class(td, "text-left font-semibold").children("Total"),
        standings(game).length > 0 &&
          game.players.map((p) => {
            const s = standings(game).find((x) => x.player.id === p.id)
            return h.td
              .key(p.id)
              .class(td, "font-black")
              .children(String(s?.total ?? 0))
          })
      )
    )
  )
}
