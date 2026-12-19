import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Button, medal } from "../../components/Ui.ts"
import { standings } from "../Game.ts"
import * as OhHell from "./OhHell.ts"
import { Store } from "../../state/GameStore.ts"
import { sheetAction } from "../../state/reduce.ts"

// The Oh Hell sheet. On top, the round being played: everyone's bid, in
// bidding order, then the tricks they took. It checks the two rules people
// forget (the dealer's bid, and that the tricks add up). Below, every round
// with its points, and the totals.

const OhHellSheetMessage = UiSchema.TaggedEnum({
  PickedBid: { round: Schema.Number, playerId: Schema.String, value: Schema.String },
  PickedTricks: { round: Schema.Number, playerId: Schema.String, value: Schema.String },
  SelectedRound: { round: Schema.Number },
  ClickedNextRound: {}
})

const toNumber = (value: string) => (value === "" ? null : Number(value))

export const OhHellSheet = Html.component({
  name: "OhHellSheet",
  // The round on top. `null` follows the game: the first round not done.
  // Entering something keeps that round on top, so finishing it doesn't
  // make it jump away; "Next round" lets go again.
  model: Schema.Struct({ viewing: Schema.NullOr(Schema.Number) }),
  message: OhHellSheetMessage,
  reads: { state: Store }
}).make({
  init: () => ({ viewing: null }),
  update: {
    PickedBid: ($, { round, playerId, value }) =>
      $.evolve({ viewing: round }).run(
        Store.set(sheetAction("ohhell", { _tag: "SetBid", round, playerId, bid: toNumber(value) }))
      ),
    PickedTricks: ($, { round, playerId, value }) =>
      $.evolve({ viewing: round }).run(
        Store.set(sheetAction("ohhell", { _tag: "SetTricks", round, playerId, tricks: toNumber(value) }))
      ),
    // Only rounds up to the one being played can be opened.
    SelectedRound: ($, { round }) => {
      const game = $.reads.state.current
      if (game === null || game.sheet._tag !== "ohhell") return $.model
      const current = OhHell.currentRound(game.sheet.rounds, game.players)
      return current === -1 || round <= current ? $.evolve({ viewing: round }) : $.model
    },
    ClickedNextRound: ($) => $.evolve({ viewing: null })
  },
  view: (h, model) => {
    const game = h.reads.state.current
    if (game === null || game.sheet._tag !== "ohhell") return h.p("No Oh Hell game in progress.")
    const { players } = game
    const { rounds } = game.sheet
    const current = OhHell.currentRound(rounds, players)
    const shown = model.viewing ?? current
    const ranks = new Map(standings(game).map((s) => [s.player.id, s]))

    const select =
      "h-11 w-full min-w-0 cursor-pointer appearance-none rounded-[4px] border-2 border-black/15 bg-transparent px-1 text-center text-base font-semibold tabular-nums [text-align-last:center] " +
      "focus:bg-pop focus:text-zinc-950 focus:shadow-[4px_4px_0_0_var(--color-hot)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-30 dark:border-white/15"
    const options = (cards: number, forbidden: number | null = null) => [
      h.option.key("none").attr("value", "").children("–"),
      ...Array.from({ length: cards + 1 }, (_, n) =>
        h.option
          .key(String(n))
          .attr("value", String(n))
          .attr("disabled", n === forbidden ? "" : undefined)
          .children(n === forbidden ? `${n} ✕` : String(n))
      )
    ]

    // ---- The round on top ------------------------------------------------------
    const roundPanel = () => {
      const round = rounds[shown]
      if (round === undefined) return null
      const dealer = players[OhHell.dealerIndex(shown, players.length)]
      const forbidden = OhHell.forbiddenBid(round, shown, players)
      const allBid = OhHell.allBid(round, players)
      const allTricks = players.every((p) => round.tricks[p.id] !== undefined)
      const done = OhHell.isRoundComplete(round, players)
      const bidsOver = OhHell.bidTotal(round) - round.cards

      // One line about the bids, one about the tricks: what to do next, or
      // what doesn't add up.
      const bidStatus = !allBid
        ? {
            tone: "muted",
            text:
              forbidden !== null && dealer !== undefined
                ? `${dealer.name} deals and bids last, and can't bid ${forbidden}.`
                : `Bids first, starting left of the dealer.`
          }
        : bidsOver === 0
          ? { tone: "error", text: `The bids add up to ${round.cards}: the dealer has to change theirs.` }
          : {
              tone: "muted",
              text: `Bids are ${Math.abs(bidsOver)} ${bidsOver > 0 ? "over" : "under"}: someone will miss.`
            }
      const trickStatus = !allBid
        ? null
        : done
          ? { tone: "ok", text: "Round done." }
          : allTricks
            ? {
                tone: "error",
                text: `The tricks add up to ${OhHell.trickTotal(round)}, but there ${round.cards === 1 ? "was 1 trick" : `were ${round.cards} tricks`}.`
              }
            : { tone: "muted", text: "Now play, then enter the tricks everyone took." }
      const statusLine = (s: { readonly tone: string; readonly text: string }) =>
        h.p
          .attr("role", s.tone === "error" ? "alert" : undefined)
          .class(
            "text-sm",
            s.tone === "error" && "font-semibold text-red-700 dark:text-red-300",
            s.tone === "ok" && "font-semibold text-emerald-700 dark:text-emerald-300",
            s.tone === "muted" && "text-zinc-600 dark:text-zinc-400"
          )
          .children(s.text)

      return h.div.class("brutal grid gap-4 bg-white p-4 sm:p-5 dark:bg-zinc-900").children(
        h.div
          .class("flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1")
          .children(
            h.h2
              .class("text-3xl font-light tracking-tight lowercase")
              .children(`Round ${shown + 1} of ${rounds.length}`),
            h.p
              .class("text-sm font-semibold")
              .children(
                `${round.cards} ${round.cards === 1 ? "card" : "cards"}`,
                dealer !== undefined && h.span.class("font-normal text-zinc-500").children(` · ${dealer.name} deals`)
              )
          ),
        h.table.class("w-full table-fixed border-collapse").children(
          h.thead.children(
            h.tr
              .class("text-xs text-zinc-500 uppercase")
              .children(
                h.th.class("py-1 text-left font-semibold").children("Player"),
                h.th.class("w-20 py-1 font-semibold sm:w-24").children("Bid"),
                h.th.class("w-20 py-1 font-semibold sm:w-24").children("Took"),
                h.th.class("w-14 py-1 text-right font-semibold").children("Pts")
              )
          ),
          h.tbody.children(
            OhHell.bidOrder(shown, players).map((p) => {
              const isDealer = p.id === dealer?.id
              const score = OhHell.scoreOf(round, p.id)
              return h.tr
                .key(p.id)
                .class("border-t border-black/5 dark:border-white/5")
                .children(
                  h.th
                    .class("truncate py-1.5 pr-2 text-left font-medium")
                    .children(
                      p.name,
                      isDealer && h.span.class("ml-1.5 text-xs font-normal text-zinc-500").children("deals")
                    ),
                  h.td.class("px-1 py-1.5").children(
                    h.select
                      .attr("aria-label", `${p.name}, bid`)
                      .class(select)
                      .value(round.bids[p.id] === undefined ? "" : String(round.bids[p.id]))
                      .on("change", ({ value }) =>
                        OhHellSheetMessage.PickedBid({ round: shown, playerId: p.id, value })
                      )
                      .children(options(round.cards, isDealer ? forbidden : null))
                  ),
                  h.td.class("px-1 py-1.5").children(
                    h.select
                      .attr("aria-label", `${p.name}, tricks taken`)
                      .class(select)
                      // Tricks come after bidding.
                      .disabled(!allBid && round.tricks[p.id] === undefined)
                      .value(round.tricks[p.id] === undefined ? "" : String(round.tricks[p.id]))
                      .on("change", ({ value }) =>
                        OhHellSheetMessage.PickedTricks({ round: shown, playerId: p.id, value })
                      )
                      .children(options(round.cards))
                  ),
                  h.td
                    .class(
                      "py-1.5 text-right text-lg font-black tabular-nums",
                      score !== null && score < 0 && "text-red-700 dark:text-red-300"
                    )
                    .children(score === null ? "" : score > 0 ? `+${score}` : String(score))
                )
            })
          )
        ),
        h.div.class("grid gap-1").children(statusLine(bidStatus), trickStatus !== null && statusLine(trickStatus)),
        // Back to the game after finishing (or fixing) a round.
        done &&
          shown !== current &&
          current !== -1 &&
          Button(h, "primary")
            .class("justify-self-start")
            .on("click", OhHellSheetMessage.ClickedNextRound())
            .children(`Next round · ${rounds[current]?.cards ?? ""} cards →`)
      )
    }

    // ---- Every round -------------------------------------------------------------
    const cellText = (round: OhHell.OhHellRound, playerId: string) => {
      const score = OhHell.scoreOf(round, playerId)
      const bid = round.bids[playerId]
      if (score !== null)
        return { main: score > 0 ? `+${score}` : String(score), sub: `${bid}/${round.tricks[playerId]}`, score }
      if (bid !== undefined) return { main: "", sub: `bid ${bid}`, score: null }
      return { main: "", sub: "", score: null }
    }

    const table = h.div.class("brutal bg-white dark:bg-zinc-900").children(
      h.table.class("w-full table-fixed border-collapse").children(
        h.thead.children(
          h.tr.class("border-b-2 border-[var(--ink)]").children(
            h.th
              .class("w-12 py-2 text-xs font-normal text-zinc-500")
              .attr("title", "Cards this round")
              .children("cards"),
            players.map((p) =>
              h.th.key(p.id).class("truncate px-0.5 py-2 text-center text-sm font-bold").children(p.name)
            )
          )
        ),
        h.tbody.children(
          rounds.map((round, r) => {
            // Rounds up to the one being played can be opened on top.
            const reachable = current === -1 || r <= current
            return h.tr
              .key(String(r))
              .class(
                "border-b border-black/5 dark:border-white/5",
                r === shown && "bg-pop/30",
                reachable ? "cursor-pointer hover:bg-pop/20" : "text-zinc-400 dark:text-zinc-600"
              )
              .on("click", OhHellSheetMessage.SelectedRound({ round: r }))
              .children(
                h.th.class("py-1 text-center text-sm font-semibold tabular-nums").children(
                  h.button
                    .attr("type", "button")
                    .attr("aria-label", `Round ${r + 1}, ${round.cards} cards`)
                    .class("w-full cursor-pointer py-1 disabled:cursor-default")
                    .disabled(!reachable)
                    .children(String(round.cards))
                ),
                players.map((p) => {
                  const cell = cellText(round, p.id)
                  return h.td
                    .key(p.id)
                    .class("px-0.5 py-1 text-center tabular-nums")
                    .children(
                      h.div
                        .class(
                          "font-bold leading-tight",
                          cell.score !== null && cell.score < 0 && "text-red-700 dark:text-red-300"
                        )
                        .children(cell.main),
                      cell.sub !== "" && h.div.class("text-[11px] leading-tight text-zinc-500").children(cell.sub)
                    )
                })
              )
          })
        ),
        h.tfoot.children(
          h.tr.class("border-t-2 border-[var(--ink)] bg-pop text-zinc-950").children(
            h.th.class("text-xs font-semibold text-zinc-600").children("Σ"),
            players.map((p) => {
              const s = ranks.get(p.id)
              return h.td
                .key(p.id)
                .class("px-0.5 py-2 text-center")
                .children(
                  h.div.class("text-xl font-black tabular-nums sm:text-2xl").children(String(s?.total ?? 0)),
                  h.div.class("text-sm leading-none").children(s === undefined ? "" : medal(h, s.rank))
                )
            })
          )
        )
      )
    )

    return h.section
      .class("grid gap-4")
      .children(
        roundPanel(),
        table,
        h.p
          .class("px-1 text-xs text-zinc-500")
          .children(
            `Hit your bid: ${OhHell.EXACT_BONUS} + ${OhHell.PER_TRICK} per trick. Miss: −${OhHell.PER_MISS} per trick off. `,
            "Tap a round to change it."
          )
      )
  }
})
