import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Button } from "../../components/Ui.ts"
import type { Player } from "../Player.ts"
import * as GinRummy from "./GinRummy.ts"
import { Store } from "../../state/GameStore.ts"
import { sheetAction } from "../../state/reduce.ts"

// The Gin Rummy sheet. On top, the next hand: who went out and how, and the
// deadwood counts, with a preview of who scores what. Below, every hand,
// and the totals, with the end bonuses once someone reaches 100.

const Kind = Schema.Literals(["knock", "gin", "bigGin", "draw"])
type Kind = typeof Kind.Type

const kinds: ReadonlyArray<{ readonly id: Kind; readonly label: string }> = [
  { id: "knock", label: "Knock" },
  { id: "gin", label: "Gin" },
  { id: "bigGin", label: "Big gin" },
  { id: "draw", label: "Draw" }
]

const howLabel = { knock: "knock", gin: "gin", bigGin: "big gin", undercut: "undercut" } as const

const GinRummySheetMessage = UiSchema.TaggedEnum({
  PickedKnocker: { playerId: Schema.String },
  PickedKind: { kind: Kind },
  UpdatedKnockerDeadwood: { value: Schema.String },
  UpdatedOtherDeadwood: { value: Schema.String },
  SubmittedHand: {},
  ClickedUndo: {}
})

type Draft = {
  readonly knocker: string | null
  readonly kind: Kind
  readonly knockerDeadwood: string
  readonly otherDeadwood: string
}

const wholeNumber = (value: string, max: number): number | null => {
  const n = Number(value)
  return value.trim() !== "" && Number.isInteger(n) && n >= 0 && n <= max ? n : null
}

// The hand the form describes, or what's still missing.
const handFrom = (draft: Draft): { readonly hand: GinRummy.Hand } | { readonly missing: string } => {
  if (draft.kind === "draw") return { hand: { _tag: "Draw" } }
  if (draft.knocker === null) return { missing: "Who went out?" }
  // Ten cards of 10 at most: 100.
  const other = wholeNumber(draft.otherDeadwood, 100)
  if (draft.kind === "gin" || draft.kind === "bigGin") {
    return other === null
      ? { missing: "Type the other player's deadwood." }
      : { hand: { _tag: "Knock", knocker: draft.knocker, kind: draft.kind, knockerDeadwood: 0, otherDeadwood: other } }
  }
  const own = wholeNumber(draft.knockerDeadwood, GinRummy.MAX_KNOCK)
  if (own === null) return { missing: `The knocker's deadwood: 0 to ${GinRummy.MAX_KNOCK}.` }
  if (other === null) return { missing: "Type the other player's deadwood." }
  return { hand: { _tag: "Knock", knocker: draft.knocker, kind: "knock", knockerDeadwood: own, otherDeadwood: other } }
}

const emptyDraft: Draft = { knocker: null, kind: "knock", knockerDeadwood: "", otherDeadwood: "" }

export const GinRummySheet = Html.component({
  name: "GinRummySheet",
  model: Schema.Struct({
    knocker: Schema.NullOr(Schema.String),
    kind: Kind,
    knockerDeadwood: Schema.String,
    otherDeadwood: Schema.String
  }),
  message: GinRummySheetMessage,
  reads: { state: Store }
}).make({
  init: () => emptyDraft,
  update: {
    PickedKnocker: ($, { playerId }) => $.evolve({ knocker: playerId }),
    // Picking gin or a draw from a knock: the knocker's count no longer applies.
    PickedKind: ($, { kind }) => $.evolve({ kind, knockerDeadwood: kind === "knock" ? $.model.knockerDeadwood : "" }),
    UpdatedKnockerDeadwood: ($, { value }) => $.evolve({ knockerDeadwood: value }),
    UpdatedOtherDeadwood: ($, { value }) => $.evolve({ otherDeadwood: value }),
    SubmittedHand: ($) => {
      const result = handFrom($.model)
      return "hand" in result
        ? $.evolve(emptyDraft).run(Store.set(sheetAction("gin", { _tag: "AddHand", hand: result.hand })))
        : $.model
    },
    ClickedUndo: ($) => $.run(Store.set(sheetAction("gin", { _tag: "Undo" })))
  },
  view: (h, model) => {
    const game = h.reads.state.current
    if (game === null || game.sheet._tag !== "gin") return h.p("No Gin Rummy game in progress.")
    const { players } = game
    const { hands } = game.sheet
    const won = GinRummy.winner(hands, players)
    const knocker = players.find((p) => p.id === model.knocker)
    const other = players.find((p) => p.id !== model.knocker)
    const result = handFrom(model)
    const preview = "hand" in result ? GinRummy.handResult(result.hand, players) : null
    const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? "?"

    const toggle = (selected: boolean) =>
      [
        "brutal-sm min-h-11 cursor-pointer px-3 py-2 text-sm font-bold transition active:scale-95",
        selected ? "bg-pop text-zinc-950" : "bg-white dark:bg-zinc-900"
      ] as const
    const numberInput = (
      label: string,
      value: string,
      max: number,
      onInput: (value: string) => typeof GinRummySheetMessage.Type
    ) =>
      h.label.class("grid gap-1.5").children(
        h.span.class("text-sm text-zinc-600 dark:text-zinc-400").children(label),
        h.input
          .attr("type", "number")
          .attr("inputmode", "numeric")
          .attr("min", "0")
          .attr("max", String(max))
          .class(
            "brutal-sm min-h-11 w-full min-w-0 bg-white px-3 text-base font-semibold tabular-nums dark:bg-zinc-900",
            "focus:shadow-[4px_4px_0_0_var(--color-hot)] focus:outline-none"
          )
          .value(value)
          .on("input", ({ value }) => onInput(value))
      )

    // ---- The next hand ----------------------------------------------------------------
    const form = h.form
      .class("brutal grid gap-4 bg-white p-4 sm:p-5 dark:bg-zinc-900")
      .on("submit", GinRummySheetMessage.SubmittedHand())
      .children(
        h.h2.class("text-3xl font-light tracking-tight lowercase").children(`Hand ${hands.length + 1}`),
        h.div
          .class("grid grid-cols-4 gap-2")
          .attr("role", "radiogroup")
          .attr("aria-label", "How the hand ended")
          .children(
            kinds.map((k) =>
              h.button
                .key(k.id)
                .attr("type", "button")
                .attr("role", "radio")
                .attr("aria-checked", model.kind === k.id ? "true" : "false")
                .class(...toggle(model.kind === k.id), "px-1")
                .on("click", GinRummySheetMessage.PickedKind({ kind: k.id }))
                .children(k.label)
            )
          ),
        model.kind !== "draw" &&
          h.div.class("grid gap-1.5").children(
            h.span
              .class("text-sm text-zinc-600 dark:text-zinc-400")
              .children(model.kind === "knock" ? "Who knocked?" : "Who went gin?"),
            h.div
              .class("grid grid-cols-2 gap-2")
              .attr("role", "radiogroup")
              .children(
                players.map((p) =>
                  h.button
                    .key(p.id)
                    .attr("type", "button")
                    .attr("role", "radio")
                    .attr("aria-checked", model.knocker === p.id ? "true" : "false")
                    .class(...toggle(model.knocker === p.id), "truncate")
                    .on("click", GinRummySheetMessage.PickedKnocker({ playerId: p.id }))
                    .children(p.name)
                )
              )
          ),
        model.kind !== "draw" &&
          knocker !== undefined &&
          other !== undefined &&
          h.div.class("grid gap-3", model.kind === "knock" && "grid-cols-2").children(
            model.kind === "knock" &&
              numberInput(`${knocker.name}'s deadwood`, model.knockerDeadwood, GinRummy.MAX_KNOCK, (value) =>
                GinRummySheetMessage.UpdatedKnockerDeadwood({ value })
              ),
            numberInput(
              model.kind === "knock" ? `${other.name}'s, after laying off` : `${other.name}'s deadwood`,
              model.otherDeadwood,
              100,
              (value) => GinRummySheetMessage.UpdatedOtherDeadwood({ value })
            )
          ),
        h.p
          .attr("aria-live", "polite")
          .class(
            "text-sm font-semibold",
            preview?._tag === "Won" && preview.how === "undercut" && "text-red-700 dark:text-red-300"
          )
          .children(
            "missing" in result
              ? h.span.class("font-normal text-zinc-600 dark:text-zinc-400").children(result.missing)
              : preview?._tag === "Draw"
                ? "A draw: nobody scores."
                : preview?._tag === "Won"
                  ? `${preview.how === "undercut" ? "Undercut! " : ""}${nameOf(preview.winnerId)} scores ${preview.points}.`
                  : ""
          ),
        h.button
          .attr("type", "submit")
          .class(
            "brutal min-h-12 cursor-pointer bg-hot px-6 text-base font-bold text-zinc-950 disabled:pointer-events-none disabled:opacity-40 sm:justify-self-start"
          )
          .disabled(!("hand" in result))
          .children("Add hand")
      )

    // ---- Every hand ---------------------------------------------------------------------
    const finals = players.map((p) => ({ player: p, ...GinRummy.finalOf(hands, players, p.id) }))
    const cell = "px-1 py-2 text-center tabular-nums"
    const table = h.div.class("brutal bg-white dark:bg-zinc-900").children(
      h.table.class("w-full table-fixed border-collapse").children(
        h.thead.children(
          h.tr.class("border-b-2 border-[var(--ink)]").children(
            h.th.class("w-24 py-2 text-left text-xs font-normal text-zinc-500 sm:w-32").children(""),
            players.map((p: Player) =>
              h.th.key(p.id).class("truncate px-1 py-2 text-center text-sm font-bold").children(p.name)
            )
          )
        ),
        h.tbody.children(
          hands.length === 0
            ? h.tr.children(
                h.td
                  .attr("colspan", String(players.length + 1))
                  .class("px-3 py-4 text-center text-sm text-zinc-500")
                  .children("No hands yet.")
              )
            : hands.map((hand, i) => {
                const r = GinRummy.handResult(hand, players)
                return h.tr
                  .key(String(i))
                  .class("border-b border-black/5 dark:border-white/5")
                  .children(
                    h.th
                      .class("px-3 py-2 text-left text-sm font-normal text-zinc-500")
                      .children(`Hand ${i + 1}`, r._tag === "Draw" && h.span.class("ml-1 text-xs").children("· draw")),
                    players.map((p) =>
                      h.td
                        .key(p.id)
                        .class(cell)
                        .children(
                          r._tag === "Won" && r.winnerId === p.id
                            ? [
                                h.div.key("pts").class("font-bold").children(`+${r.points}`),
                                h.div
                                  .key("how")
                                  .class(
                                    "text-[11px] leading-tight",
                                    r.how === "undercut" ? "text-red-700 dark:text-red-300" : "text-zinc-500"
                                  )
                                  .children(howLabel[r.how])
                              ]
                            : h.span.class("text-zinc-400").children("–")
                        )
                    )
                  )
              })
        ),
        h.tfoot.children(
          won !== null &&
            h.tr
              .key("bonus")
              .class("border-t border-black/10 text-sm dark:border-white/10")
              .children(
                h.th.class("px-3 py-2 text-left font-normal text-zinc-600 dark:text-zinc-400").children("Bonuses"),
                finals.map((f) =>
                  h.td
                    .key(f.player.id)
                    .class(cell)
                    .children(
                      h.div.class("font-semibold").children(`+${f.lineBonus + f.gameBonus}`),
                      h.div
                        .class("text-[11px] leading-tight text-zinc-500")
                        .children(f.gameBonus > 0 ? `game ${f.gameBonus} · line ${f.lineBonus}` : `line ${f.lineBonus}`)
                    )
                )
              ),
          h.tr
            .key("total")
            .class("border-t-2 border-[var(--ink)] bg-pop text-zinc-950")
            .children(
              h.th.class("px-3 text-left text-xs font-semibold text-zinc-600 uppercase").children("Total"),
              finals.map((f) =>
                h.td
                  .key(f.player.id)
                  .class(cell)
                  .children(
                    h.div.class("text-xl font-black sm:text-2xl").children(String(f.total)),
                    won === null &&
                      h.div
                        .class("text-[11px] text-zinc-600")
                        .children(`${Math.max(0, GinRummy.GAME_TO - f.points)} to go`)
                  )
              )
            )
        )
      )
    )

    const last = hands[hands.length - 1]
    return h.section
      .class("grid gap-4")
      .children(
        won === null && form,
        table,
        last !== undefined &&
          Button(h, "ghost")
            .class("justify-self-start")
            .on("click", GinRummySheetMessage.ClickedUndo())
            .children(`↶ Undo hand ${hands.length}`)
      )
  }
})
