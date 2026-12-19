import type { Html } from "effect/ui/html"
import { Emoji } from "../../components/Emoji.ts"
import { buttonClass, formatDate } from "../../components/Ui.ts"
import { type Game, standings } from "../../games/Game.ts"
import { AppRoute } from "../../routes.ts"

export const PastGameCard = <M>(h: Html.H<M>, game: Game) => {
  const winners = standings(game).filter((s) => s.rank === 1)
  return h.li
    .key(game.id)
    .class("group relative")
    .children(
      h.a
        .class("brutal grid h-full gap-3 bg-white p-5 hover:bg-pop hover:text-zinc-950 dark:bg-zinc-900")
        .attr("href", AppRoute.Result.href({ params: { id: game.id } }))
        .children(
          h.div
            .class("flex items-start justify-between gap-2")
            .children(
              h.h3.class("text-2xl font-light").children(game.title),
              h.span
                .class("shrink-0 text-xs text-zinc-500")
                .children(game.finishedAt === null ? "" : formatDate(game.finishedAt))
            ),
          h.p
            .class("text-sm")
            .children(
              Emoji(h, "🏆"),
              " ",
              h.strong.class("text-zinc-950 dark:text-white").children(winners.map((w) => w.player.name).join(" & ")),
              h.span.class("text-zinc-600 dark:text-zinc-400").children(` · ${winners[0]?.total ?? 0} pts`)
            ),
          h.p.class("text-xs text-zinc-500").children(game.players.map((p) => p.name).join(", "))
        ),
      h.a
        .class(
          buttonClass("ghost"),
          "absolute right-2 bottom-2 px-3 text-xs sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
        )
        .attr("href", AppRoute.NewGame.href({ search: { game: game.sheet._tag, from: game.id } }))
        .children("↻ Rematch")
    )
}

export const pastGamesGrid = "grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
