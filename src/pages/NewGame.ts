import { Schema } from "effect"
import { Command, Head, Router, UiSchema } from "effect/ui"
import { Html, HtmlCommand } from "effect/ui/html"
import { Alert, Button, TextInput } from "../components/Ui.ts"
import { type PlayerCount, playersLabel } from "../games/Player.ts"
import { GameId, gameTypeById } from "../games/registry.ts"
import { Store } from "../state/GameStore.ts"
import { AppRoute } from "../routes.ts"
import { Emoji } from "../components/Emoji.ts"
import { Breadcrumb } from "../components/Breadcrumb.ts"
import { RulesLink } from "../components/RulesLink.ts"

const Navigation = Router.navigable(AppRoute)

// A game for one can start without a name; the player gets this one.
const SOLO_NAME = "Player 1"

// "Gin Rummy is for 2 players." / "Cribbage is for 2–3 players."
const playersRule = (gameType: { readonly title: string; readonly players: PlayerCount }) =>
  `${gameType.title} is for ${playersLabel(gameType.players)}.`

// The player name field, so focus can go back to it after adding a player.
const PlayerName = Html.ref("PlayerName", "input")

const NewGameMessage = UiSchema.TaggedEnum({
  UpdatedTitle: { title: Schema.String },
  UpdatedDraft: { name: Schema.String },
  SubmittedPlayer: {},
  RemovedPlayer: { index: Schema.Number },
  MovedPlayerUp: { index: Schema.Number },
  UsedLastPlayers: {},
  ClickedStart: {}
})

const sectionTitle = "text-3xl font-light tracking-tight text-zinc-500 lowercase"

export const NewGame = Html.component({
  name: "NewGame",
  // Where the form starts: the game type picked on Home, or, for a rematch,
  // the earlier game's type, name and players.
  props: Schema.Struct({
    game: GameId,
    title: Schema.String,
    playerNames: Schema.Array(Schema.String),
    rematch: Schema.Boolean
  }),
  model: Schema.Struct({
    game: GameId,
    title: Schema.String,
    names: Schema.Array(Schema.String),
    draft: Schema.String,
    error: Schema.NullOr(Schema.String)
  }),
  message: NewGameMessage,
  reads: { state: Store }
}).make({
  init: ($) => ({ game: $.props.game, title: $.props.title, names: $.props.playerNames, draft: "", error: null }),
  update: {
    UpdatedTitle: ($, { title }) => $.evolve({ title }),
    UpdatedDraft: ($, { name }) => $.evolve({ draft: name, error: null }),
    SubmittedPlayer: ($) => {
      const name = $.model.draft.trim()
      if (name === "") return $.model
      const gameType = gameTypeById($.model.game)
      if ($.model.names.length >= gameType.players.max) return $.evolve({ error: playersRule(gameType) })
      // Back to the name field, ready for the next player (tapping Add moves
      // focus to the button).
      return $.evolve({ names: (names) => [...names, name], draft: "", error: null }).run(
        HtmlCommand.focus(PlayerName, () => null).pipe(Command.asNoop)
      )
    },
    RemovedPlayer: ($, { index }) => $.evolve({ names: (names) => names.filter((_, i) => i !== index) }),
    MovedPlayerUp: ($, { index }) =>
      $.evolve({
        names: (names) =>
          index <= 0
            ? names
            : [...names.slice(0, index - 1), names[index]!, names[index - 1]!, ...names.slice(index + 1)]
      }),
    // `$.reads` gives update the saved state too.
    UsedLastPlayers: ($) => {
      const last = $.reads.state.current ?? $.reads.state.history[0]
      const max = gameTypeById($.model.game).players.max
      return last === undefined || last.players.length > max
        ? $.model
        : $.evolve({ names: last.players.map((p) => p.name), error: null })
    },
    ClickedStart: ($) => {
      // A name still in the box counts too: an easy one to forget.
      const draft = $.model.draft.trim()
      const gameType = gameTypeById($.model.game)
      const { min, max } = gameType.players
      // Once full, the name field is gone, so what's left in it doesn't count.
      const named = draft === "" || $.model.names.length >= max ? $.model.names : [...$.model.names, draft]
      // Playing alone needs no name.
      const playerNames = named.length === 0 && min <= 1 ? [SOLO_NAME] : named
      if (playerNames.length < min || playerNames.length > max) return $.evolve({ error: playersRule(gameType) })
      // Two Commands: save the new game, then go to its score sheet.
      return $.run(Store.set({ _tag: "StartGame", gameType: $.model.game, title: $.model.title, playerNames })).run(
        Navigation.Play.push().pipe(Command.asNoop)
      )
    }
  },
  head: () => [Head.title("New game")],
  view: (h, model) => {
    const gameType = gameTypeById(model.game)
    const lastGame = h.reads.state.current ?? h.reads.state.history[0]
    const { min, max } = gameType.players
    const full = model.names.length >= max

    return h.div.class("mx-auto grid max-w-3xl gap-8").children(
      h.div.class("grid gap-2").children(
        // The game was picked on Home; the way back is up here.
        h.div
          .class("flex items-center justify-between gap-3")
          .children(Breadcrumb(h, h.props.rematch ? "Rematch" : "New game"), RulesLink(h, model.game)),
        h.h1
          .class("flex items-center gap-3 text-5xl font-light tracking-tight break-words sm:text-7xl lowercase")
          .children(Emoji(h, gameType.icon), gameType.title),
        h.p
          .class("text-zinc-600 dark:text-zinc-400")
          .children(
            h.props.rematch ? "Same game and players. Add or remove players before you start." : gameType.description
          )
      ),

      h.label.class("grid gap-1.5").children(
        h.span.class("text-sm text-zinc-600 dark:text-zinc-400").children("Name (optional)"),
        TextInput(h)
          .attr("placeholder", gameType.title)
          .value(model.title)
          .on("input", ({ value }) => NewGameMessage.UpdatedTitle({ title: value }))
      ),

      // ---- Who's playing? -------------------------------------------------
      h.section.class("grid gap-3").children(
        h.div
          .class("flex items-center justify-between")
          .children(
            h.h2.class(sectionTitle).children(`Players (${model.names.length})`),
            lastGame !== undefined &&
              lastGame.players.length <= max &&
              model.names.length === 0 &&
              Button(h, "ghost").on("click", NewGameMessage.UsedLastPlayers()).children("↻ Same as last game")
          ),
        h.p
          .class("-mt-2 text-sm text-zinc-600 dark:text-zinc-400")
          .children(
            min <= 1 && model.names.length === 0
              ? `${playersRule(gameType)} Playing alone? Just start, no name needed.`
              : playersRule(gameType)
          ),
        // Once the game is full, the field goes until someone is removed.
        !full &&
          h.form
            .class("flex gap-2")
            .on("submit", NewGameMessage.SubmittedPlayer())
            .children(
              TextInput(h)
                .ref(PlayerName)
                .attr("placeholder", "Player name, then Enter")
                .attr("aria-label", "Player name")
                .value(model.draft)
                .on("input", ({ value }) => NewGameMessage.UpdatedDraft({ name: value })),
              Button(h, "secondary")
                .attr("type", "submit")
                .disabled(model.draft.trim() === "")
                .children("Add")
            ),
        model.names.length > 0 &&
          h.ol.class("grid gap-2 sm:grid-cols-2").children(
            model.names.map((name, index) =>
              // Names can repeat, so the position is the key.
              h.li
                .key(String(index))
                .class("brutal-sm flex items-center gap-3 bg-white py-2 pr-2 pl-4 dark:bg-zinc-900")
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

      // ---- Go -------------------------------------------------------------
      // On phones this bar sticks above the tab bar, so Start is always in reach.
      h.section
        .class(
          "sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 -mx-4 grid gap-3 border-t border-black/10 dark:border-white/10 bg-zinc-50/95 dark:bg-zinc-950/95 px-4 py-3 backdrop-blur",
          "sm:static sm:mx-0 sm:justify-items-start sm:border-0 sm:bg-transparent sm:p-0"
        )
        .children(
          model.error && Alert(h).children(model.error),
          h.reads.state.current !== null &&
            h.p
              .class("text-sm text-amber-700 dark:text-amber-300")
              .children(`⚠ Starting replaces your game in progress (“${h.reads.state.current.title}”).`),
          Button(h, "primary")
            .class("min-h-14 w-full text-base sm:w-auto sm:px-8")
            .on("click", NewGameMessage.ClickedStart())
            // A game for one starts without names; others need someone first.
            .disabled(min > 1 && model.names.length === 0 && model.draft.trim() === "")
            .children("Start game →")
        )
    )
  }
})
