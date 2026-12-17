import { Effect, Schema } from "effect"
import { Route } from "effect/ui"
import { PresetId } from "./domain/Game.ts"

// Pages import this file to print links, and App imports the pages, so the
// routes live apart from App.ts to avoid an import cycle.
export const AppRoute = Route.union({
  // Your game in progress and past games.
  Index: Route.make("/"),
  // Pick a game type and add players. `?preset=yahtzee` preselects the game
  // type; `?from=<game id>` fills in a rematch of that game.
  NewGame: Route.make("/new", {
    search: {
      preset: PresetId.pipe(Schema.withDecodingDefaultKey(Effect.succeed("rounds" as const))),
      from: Schema.optional(Schema.String)
    }
  }),
  // The score sheet of the game in progress.
  Play: Route.make("/play"),
  // The results of one game.
  Result: Route.make("/games/:id", { params: { id: Schema.String } }),
  // Handy things for the game table.
  Tools: Route.make("/tools"),
  Dice: Route.make("/tools/dice"),
  List: Route.make("/tools/list"),
  Timer: Route.make("/tools/timer"),
  NotFound: Route.make("/*")
})
