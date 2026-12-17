import { Schema } from "effect"
import { Command, Head, Router, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Alert, Button, TextInput } from "../components/Ui.ts"
import { PresetId, presetById, presets } from "../domain/Game.ts"
import { Store } from "../games/GameStore.ts"
import { AppRoute } from "../routes.ts"

const Navigation = Router.navigable(AppRoute)

const MAX_PLAYERS = 12

const NewGameMessage = UiSchema.TaggedEnum({
  PickedPreset: { preset: PresetId },
  UpdatedTitle: { title: Schema.String },
  UpdatedDraft: { name: Schema.String },
  SubmittedPlayer: {},
  RemovedPlayer: { index: Schema.Number },
  MovedPlayerUp: { index: Schema.Number },
  UsedLastPlayers: {},
  ClickedStart: {}
})

const sectionTitle = "text-sm font-semibold tracking-widest text-zinc-500 uppercase"

export const NewGame = Html.component({
  name: "NewGame",
  // Where the form starts: the game type picked on Home, or, for a rematch,
  // the earlier game's type, name and players.
  props: Schema.Struct({
    preset: PresetId,
    title: Schema.String,
    playerNames: Schema.Array(Schema.String),
    rematch: Schema.Boolean
  }),
  model: Schema.Struct({
    preset: PresetId,
    title: Schema.String,
    names: Schema.Array(Schema.String),
    draft: Schema.String,
    error: Schema.NullOr(Schema.String)
  }),
  message: NewGameMessage,
  reads: { state: Store }
}).make({
  init: ($) => ({ preset: $.props.preset, title: $.props.title, names: $.props.playerNames, draft: "", error: null }),
  update: {
    PickedPreset: ($, { preset }) => $.evolve({ preset, error: null }),
    UpdatedTitle: ($, { title }) => $.evolve({ title }),
    UpdatedDraft: ($, { name }) => $.evolve({ draft: name, error: null }),
    SubmittedPlayer: ($) => {
      const name = $.model.draft.trim()
      if (name === "") return $.model
      if ($.model.names.length >= MAX_PLAYERS) return $.evolve({ error: `${MAX_PLAYERS} players is the max.` })
      return $.evolve({ names: (names) => [...names, name], draft: "", error: null })
    },
    RemovedPlayer: ($, { index }) => $.evolve({ names: (names) => names.filter((_, i) => i !== index) }),
    MovedPlayerUp: ($, { index }) =>
      $.evolve({
        names: (names) =>
          index <= 0 ? names : [...names.slice(0, index - 1), names[index]!, names[index - 1]!, ...names.slice(index + 1)]
      }),
    // `$.reads` gives update the saved state too.
    UsedLastPlayers: ($) => {
      const last = $.reads.state.current ?? $.reads.state.history[0]
      return last === undefined ? $.model : $.evolve({ names: last.players.map((p) => p.name), error: null })
    },
    ClickedStart: ($) => {
      // A name still in the box counts too: an easy one to forget.
      const draft = $.model.draft.trim()
      const playerNames = draft === "" ? $.model.names : [...$.model.names, draft]
      if (playerNames.length === 0) return $.evolve({ error: "Add at least one player." })
      // Two Commands: save the new game, then go to its score sheet.
      return $.run(Store.set({ _tag: "StartGame", title: $.model.title, playerNames, preset: $.model.preset }))
        .run(Navigation.Play.push().pipe(Command.asNoop))
    }
  },
  head: () => [Head.title("New game")],
  view: (h, model) => {
    const preset = presetById(model.preset)
    const lastGame = h.reads.state.current ?? h.reads.state.history[0]

    return h.div.class("mx-auto grid max-w-3xl gap-8").children(
      h.div.class("grid gap-1").children(
        h.h1.class("text-2xl font-black tracking-tight sm:text-3xl").children(h.props.rematch ? "Rematch" : "New game"),
        h.props.rematch &&
          h.p.class("text-zinc-600 dark:text-zinc-400").children("Same game and players. Add or remove players before you start.")
      ),

      // ---- 1. What are we playing? ---------------------------------------
      h.section.class("grid gap-3").children(
        h.h2.class(sectionTitle).children("1 · Game"),
        h.div.class("grid gap-2 sm:grid-cols-2 sm:gap-3").attr("role", "radiogroup").children(
          presets.map((p) =>
            h.button
              .key(p.id)
              .attr("type", "button")
              .attr("role", "radio")
              .attr("aria-checked", p.id === model.preset ? "true" : "false")
              .class(
                "grid cursor-pointer content-start gap-1 rounded-2xl p-3 text-left ring-1 transition active:scale-[.98] sm:p-4",
                p.id === model.preset
                  ? "bg-red-600/15 ring-red-500/60"
                  : "bg-white/60 dark:bg-zinc-900/60 ring-black/10 dark:ring-white/10 hover:bg-white dark:hover:bg-zinc-900 hover:ring-black/20 dark:hover:ring-white/20"
              )
              .on("click", NewGameMessage.PickedPreset({ preset: p.id }))
              .children(
                h.span.class("text-2xl").children(p.icon),
                h.span.class("text-sm leading-tight font-semibold sm:text-base").children(p.title),
                h.span.class("text-sm text-zinc-600 dark:text-zinc-400").children(p.description)
              )
          )
        ),
        h.label.class("grid gap-1.5").children(
          h.span.class("text-sm text-zinc-600 dark:text-zinc-400").children("Name (optional)"),
          TextInput(h)
            .attr("placeholder", preset.title)
            .value(model.title)
            .on("input", ({ value }) => NewGameMessage.UpdatedTitle({ title: value }))
        )
      ),

      // ---- 2. Who's playing? ---------------------------------------------
      h.section.class("grid gap-3").children(
        h.div.class("flex items-center justify-between").children(
          h.h2.class(sectionTitle).children(`2 · Players (${model.names.length})`),
          lastGame !== undefined &&
            model.names.length === 0 &&
            Button(h, "ghost").on("click", NewGameMessage.UsedLastPlayers()).children("↻ Same as last game")
        ),
        h.form.class("flex gap-2").on("submit", NewGameMessage.SubmittedPlayer()).children(
          TextInput(h)
            .attr("placeholder", "Player name, then Enter")
            .attr("aria-label", "Player name")
            .value(model.draft)
            .on("input", ({ value }) => NewGameMessage.UpdatedDraft({ name: value })),
          Button(h, "secondary").attr("type", "submit").disabled(model.draft.trim() === "").children("Add")
        ),
        model.names.length > 0 &&
          h.ol.class("grid gap-2 sm:grid-cols-2").children(
            model.names.map((name, index) =>
              // Names can repeat, so the position is the key.
              h.li
                .key(String(index))
                .class("flex items-center gap-3 rounded-xl bg-black/5 dark:bg-white/5 py-2 pr-2 pl-4 ring-1 ring-black/10 dark:ring-white/10")
                .children(
                  h.span.class("w-5 text-sm text-zinc-500 tabular-nums").children(String(index + 1)),
                  h.span.class("flex-1 truncate font-medium").children(name),
                  index > 0 &&
                    Button(h, "ghost")
                      .class("px-2 py-1")
                      .attr("aria-label", `Move ${name} up`)
                      .on("click", NewGameMessage.MovedPlayerUp({ index }))
                      .children("↑"),
                  Button(h, "ghost")
                    .class("px-2 py-1")
                    .attr("aria-label", `Remove ${name}`)
                    .on("click", NewGameMessage.RemovedPlayer({ index }))
                    .children("✕")
                )
            )
          )
      ),

      // ---- 3. Go -----------------------------------------------------------
      // On phones this bar sticks above the tab bar, so Start is always in reach.
      h.section.class(
        "sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 -mx-4 grid gap-3 border-t border-black/10 dark:border-white/10 bg-zinc-50/95 dark:bg-zinc-950/95 px-4 py-3 backdrop-blur",
        "sm:static sm:mx-0 sm:justify-items-start sm:border-0 sm:bg-transparent sm:p-0"
      ).children(
        model.error && Alert(h).children(model.error),
        h.reads.state.current !== null &&
          h.p.class("text-sm text-amber-700 dark:text-amber-300").children(
            `⚠ Starting replaces your game in progress (“${h.reads.state.current.title}”).`
          ),
        Button(h, "primary")
          .class("min-h-14 w-full text-base sm:w-auto sm:px-8")
          .on("click", NewGameMessage.ClickedStart())
          .disabled(model.names.length === 0 && model.draft.trim() === "")
          .children("Start game →")
      )
    )
  }
})
