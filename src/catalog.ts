import { Schema } from "effect"
import type { EmojiChar } from "./components/Emoji.ts"
import type { PlayerCount } from "./games/Player.ts"
import { allGameTypes, GameId } from "./games/registry.ts"
import { AppRoute } from "./routes.ts"

// Everything Home offers, games and tools alike. Each goes through the same
// steps: a card on Home, a star, and a start. `players` says what starting
// asks for: a game asks who's playing, within its count (New game); a tool
// has none and opens straight away. A new game or tool only needs an entry
// here; games come from the game types (games/registry.ts).

export const ToolId = Schema.Literals(["dice", "list", "timer"])
export type ToolId = typeof ToolId.Type

export type EntryId = GameId | ToolId

export type Entry = {
  readonly id: EntryId
  readonly icon: EmojiChar
  readonly title: string
  readonly description: string
  // null: no players, like the tools.
  readonly players: PlayerCount | null
  // The game type whose rules page this has, if any.
  readonly rules: GameId | null
  // A function: links are printed while rendering, when the router knows
  // the `/yatsheet/` base path.
  readonly href: () => string
}

const games: ReadonlyArray<Entry> = allGameTypes.map((g) => ({
  id: g.id,
  icon: g.icon,
  title: g.title,
  description: g.description,
  players: g.players,
  rules: g.id,
  href: () => AppRoute.NewGame.href({ search: { game: g.id } })
}))

// Each tool exactly once: adding an id to ToolId without an entry here
// doesn't type-check.
const toolEntries: { readonly [T in ToolId]: Omit<Entry, "id"> } = {
  dice: {
    icon: "🎲",
    title: "Dice",
    description: "Roll a d6, d12 or d20.",
    players: null,
    rules: null,
    href: () => AppRoute.Dice.href()
  },
  list: {
    icon: "📝",
    title: "List",
    description: "A checklist that's still there after a reload.",
    players: null,
    rules: null,
    href: () => AppRoute.List.href()
  },
  timer: {
    icon: "⏱️",
    title: "Timer",
    description: "A stopwatch, or a countdown for turns.",
    players: null,
    rules: null,
    href: () => AppRoute.Timer.href()
  }
}

export const tools: ReadonlyArray<Entry> = ToolId.literals.map((id) => ({ id, ...toolEntries[id] }))

// Games first, then tools: the order Home shows them in.
export const catalog: ReadonlyArray<Entry> = [...games, ...tools]

// What can be starred: everything in the catalog.
export const StarId = Schema.Literals([...GameId.literals, ...ToolId.literals])
export type StarId = typeof StarId.Type
