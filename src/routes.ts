import { Effect, Schema } from "effect"
import { Route } from "effect/ui"
import { GameId } from "./games/registry.ts"

export const AppRoute = Route.union({
  Index: Route.make("/"),
  NewGame: Route.make("/new", {
    search: {
      game: GameId.pipe(Schema.withDecodingDefaultKey(Effect.succeed("rounds" as const))),
      from: Schema.optional(Schema.String)
    }
  }),
  Play: Route.make("/play"),
  History: Route.make("/games"),
  Result: Route.make("/games/:id", { params: { id: Schema.String } }),
  Tools: Route.make("/tools"),
  Dice: Route.make("/tools/dice"),
  List: Route.make("/tools/list"),
  Timer: Route.make("/tools/timer"),
  Rules: Route.make("/rules/:game", { params: { game: GameId } }),
  About: Route.make("/about"),
  NotFound: Route.make("/*")
})
