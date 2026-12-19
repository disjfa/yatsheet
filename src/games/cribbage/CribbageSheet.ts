import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Button, buttonClass } from "../../components/Ui.ts"
import * as Cribbage from "./Cribbage.ts"
import { Store } from "../../state/GameStore.ts"
import { sheetAction } from "../../state/reduce.ts"

// The cribbage board. On top, the board itself: a lane per player, 120
// holes snaking in four rows, a front and a back peg each. Below, a panel
// per player to peg points: quick buttons for pegging, a box for counting a
// hand or the crib. Every move can be undone.

const CribbageSheetMessage = UiSchema.TaggedEnum({
  Pegged: { playerId: Schema.String, points: Schema.Number },
  UpdatedCount: { playerId: Schema.String, value: Schema.String },
  SubmittedCount: { playerId: Schema.String },
  ClickedUndo: {}
})

// Peg colors per seat, from the Flat UI French palette: Mandarin Red,
// Azraq Blue, Aurora Green.
const pegColors = ["#e55039", "#4a69bd", "#38ada9"] as const
const colorOf = (seat: number) => pegColors[seat % pegColors.length]!

// The most a hand (or crib) can score.
const MAX_COUNT = 29

// ---- Board geometry (SVG units) ---------------------------------------------------
const WIDTH = 320
const LEFT = 16 // room for the start and finish holes
const HOLE_GAP = 9
const GROUP_GAP = 5 // extra space after every 5 holes
const LANE = 10
const ROW_PADDING = 5
const columnX = (column: number) => LEFT + column * HOLE_GAP + Math.floor(column / 5) * GROUP_GAP

export const CribbageSheet = Html.component({
  name: "CribbageSheet",
  // What's typed in each player's count box, by player id.
  model: Schema.Struct({ counts: Schema.Record(Schema.String, Schema.String) }),
  message: CribbageSheetMessage,
  reads: { state: Store }
}).make({
  init: () => ({ counts: {} }),
  update: {
    Pegged: ($, { playerId, points }) => $.run(Store.set(sheetAction("cribbage", { _tag: "Peg", playerId, points }))),
    UpdatedCount: ($, { playerId, value }) => $.evolve({ counts: (counts) => ({ ...counts, [playerId]: value }) }),
    SubmittedCount: ($, { playerId }) => {
      const points = Number($.model.counts[playerId] ?? "")
      const cleared = $.evolve({ counts: (counts) => ({ ...counts, [playerId]: "" }) })
      return Number.isInteger(points) && points > 0 && points <= MAX_COUNT
        ? cleared.run(Store.set(sheetAction("cribbage", { _tag: "Peg", playerId, points })))
        : cleared
    },
    ClickedUndo: ($) => $.run(Store.set(sheetAction("cribbage", { _tag: "Undo" })))
  },
  view: (h, model) => {
    const game = h.reads.state.current
    if (game === null || game.sheet._tag !== "cribbage") return h.p("No cribbage game in progress.")
    const { players } = game
    const { pegs } = game.sheet
    const won = Cribbage.winner(pegs, players)
    const last = pegs[pegs.length - 1]
    const lastPlayer = players.find((p) => p.id === last?.playerId)

    // ---- The board -----------------------------------------------------------------
    const rowHeight = players.length * LANE + ROW_PADDING * 2
    const height = Cribbage.ROWS * rowHeight + (Cribbage.ROWS - 1) * 6
    const rowTop = (row: number) => row * (rowHeight + 6)
    const laneY = (row: number, lane: number) => rowTop(row) + ROW_PADDING + LANE / 2 + lane * LANE
    // Where a score sits: 0 is the start (left of row 1), 121 the finish
    // (left of row 4, where the track ends).
    const holeXY = (hole: number, lane: number) => {
      if (hole <= 0) return { x: 7, y: laneY(0, lane) }
      if (hole >= Cribbage.WIN) return { x: 7, y: laneY(Cribbage.ROWS - 1, lane) }
      const { row, column } = Cribbage.holePosition(hole)
      return { x: columnX(column), y: laneY(row, lane) }
    }
    // A line across the track just before a hole, with its number.
    const marker = (hole: number, label: string) => {
      const { row, column } = Cribbage.holePosition(hole)
      const x = columnX(column) + (row % 2 === 0 ? -HOLE_GAP / 2 : HOLE_GAP / 2)
      return [
        h.line.key(`m${hole}`).attrs({
          x1: String(x),
          x2: String(x),
          y1: String(rowTop(row) + 2),
          y2: String(rowTop(row) + rowHeight - 2),
          stroke: "currentColor",
          "stroke-width": "0.8",
          "stroke-dasharray": "2 1.5",
          opacity: "0.6"
        }),
        h.svgText
          .key(`t${hole}`)
          .attrs({
            x: String(x),
            y: String(rowTop(row) + rowHeight + 4.2),
            "text-anchor": "middle",
            "font-size": "5",
            fill: "currentColor",
            opacity: "0.7"
          })
          .children(label)
      ]
    }
    const peg = (key: string, hole: number, lane: number, front: boolean) => {
      const { x, y } = holeXY(hole, lane)
      return h.circle.key(key).attrs({
        cx: String(x),
        cy: String(y),
        r: front ? "4.2" : "3.4",
        fill: colorOf(lane),
        opacity: front ? "1" : "0.45",
        stroke: front ? "white" : "none",
        "stroke-width": "0.8"
      })
    }

    const board = h.svg
      .class("w-full text-zinc-900 dark:text-zinc-100")
      .attrs({
        viewBox: `0 -2 ${WIDTH} ${height + 8}`,
        role: "img",
        "aria-label": players.map((p) => `${p.name} ${Cribbage.total(pegs, p.id)}`).join(", ")
      })
      .children(
        // The rows of the track.
        Array.from({ length: Cribbage.ROWS }, (_, row) =>
          h.rect.key(`row${row}`).attrs({
            x: String(LEFT - 6),
            y: String(rowTop(row)),
            width: String(columnX(29) - LEFT + 12),
            height: String(rowHeight),
            rx: "3",
            fill: "currentColor",
            opacity: "0.06"
          })
        ),
        // Start and finish.
        h.rect.key("start").attrs({
          x: "2",
          y: String(rowTop(0)),
          width: "10",
          height: String(rowHeight),
          rx: "3",
          fill: "currentColor",
          opacity: "0.12"
        }),
        h.rect
          .key("finish")
          .attrs({ x: "2", y: String(rowTop(3)), width: "10", height: String(rowHeight), rx: "3", fill: "#fad390" }),
        // Every hole, for every lane.
        Array.from({ length: 120 }, (_, i) => i + 1).flatMap((hole) =>
          players.map((_, lane) => {
            const { x, y } = holeXY(hole, lane)
            return h.circle
              .key(`h${hole}-${lane}`)
              .attrs({ cx: String(x), cy: String(y), r: "1.6", fill: "currentColor", opacity: "0.35" })
          })
        ),
        marker(61, "61"),
        marker(Cribbage.SKUNK_LINE, "skunk"),
        // The pegs: the back one first, so the front one sits on top.
        players.flatMap((p, lane) => [
          peg(`back-${p.id}`, Cribbage.backPeg(pegs, p.id), lane, false),
          peg(`front-${p.id}`, Cribbage.total(pegs, p.id), lane, true)
        ])
      )

    // ---- A panel per player ------------------------------------------------------
    const panel = (p: (typeof players)[number], seat: number) => {
      const score = Cribbage.total(pegs, p.id)
      const moves = pegs
        .filter((x) => x.playerId === p.id)
        .slice(-5)
        .map((x) => `+${x.points}`)
      return h.div
        .key(p.id)
        .class("brutal grid gap-3 bg-white p-4 dark:bg-zinc-900")
        .children(
          h.div
            .class("flex items-center justify-between gap-3")
            .children(
              h.div
                .class("flex min-w-0 items-center gap-2")
                .children(
                  h.span
                    .class("size-4 shrink-0 rounded-full border-2 border-white shadow")
                    .attr("style", `background:${colorOf(seat)}`),
                  h.span.class("truncate text-lg font-semibold").children(p.name)
                ),
              h.div
                .class("text-right")
                .children(
                  h.div.class("text-3xl font-black tabular-nums").children(String(score)),
                  h.div
                    .class("text-xs text-zinc-500")
                    .children(won?.id === p.id ? "wins!" : `${Cribbage.WIN - score} to go`)
                )
            ),
          // Pegging: quick buttons.
          h.div.class("grid grid-cols-6 gap-1.5").children(
            [1, 2, 3, 4, 5, 6].map((n) =>
              Button(h, "secondary")
                .key(String(n))
                .class("px-0 py-2 tabular-nums")
                .attr("aria-label", `${p.name} pegs ${n}`)
                .disabled(won !== null)
                .on("click", CribbageSheetMessage.Pegged({ playerId: p.id, points: n }))
                .children(`+${n}`)
            )
          ),
          // Counting a hand or the crib: type the count.
          h.form
            .class("flex gap-2")
            .on("submit", CribbageSheetMessage.SubmittedCount({ playerId: p.id }))
            .children(
              h.input
                .attr("type", "number")
                .attr("inputmode", "numeric")
                .attr("min", "1")
                .attr("max", String(MAX_COUNT))
                .attr("placeholder", "Hand or crib")
                .attr("aria-label", `${p.name}, hand or crib count`)
                .class(
                  "brutal-sm min-h-11 w-full min-w-0 bg-white px-3 text-base font-semibold tabular-nums dark:bg-zinc-900",
                  "placeholder:font-normal placeholder:text-zinc-500 focus:shadow-[4px_4px_0_0_var(--color-hot)] focus:outline-none"
                )
                .disabled(won !== null)
                .value(model.counts[p.id] ?? "")
                .on("input", ({ value }) => CribbageSheetMessage.UpdatedCount({ playerId: p.id, value })),
              h.button
                .attr("type", "submit")
                .class(buttonClass("primary"))
                .disabled(won !== null || (model.counts[p.id] ?? "").trim() === "")
                .children("Add")
            ),
          moves.length > 0 && h.p.class("text-xs text-zinc-500 tabular-nums").children(`Last: ${moves.join(" ")}`)
        )
    }

    return h.section.class("grid gap-4").children(
      // The board stays in view below the top bar while you scroll to a
      // player's buttons.
      h.div
        .class(
          "brutal sticky top-[calc(3.5rem+env(safe-area-inset-top)+2px)] z-10 bg-[#f7e7c6] p-3 text-zinc-900 sm:top-[calc(4rem+env(safe-area-inset-top)+2px)] sm:p-4 dark:bg-zinc-900 dark:text-zinc-100"
        )
        .children(board),
      h.div.class("flex flex-wrap items-center justify-between gap-2").children(
        h.p
          .class("text-sm text-zinc-600 dark:text-zinc-400")
          .children(
            won !== null
              ? `${won.name} reached ${Cribbage.WIN}.`
              : last !== undefined && lastPlayer !== undefined
                ? `Last move: ${lastPlayer.name} +${last.points}`
                : "Tap to peg points. Type a count for a hand or the crib."
          ),
        last !== undefined &&
          Button(h, "ghost")
            .on("click", CribbageSheetMessage.ClickedUndo())
            .children(lastPlayer === undefined ? "↶ Undo" : `↶ Undo +${last.points} ${lastPlayer.name}`)
      ),
      h.div.class("grid gap-4", players.length === 3 ? "lg:grid-cols-3" : "sm:grid-cols-2").children(players.map(panel))
    )
  }
})
