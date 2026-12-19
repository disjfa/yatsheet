import { Schema } from "effect"
import type { EmojiChar } from "./components/Emoji.ts"
import type { PlayerCount } from "./games/Player.ts"
import { allGameTypes, GameId } from "./games/registry.ts"
import { AppRoute } from "./routes.ts"

export const ToolId = Schema.Literals(["dice", "list", "timer"])
export type ToolId = typeof ToolId.Type

export type EntryId = GameId | ToolId

export type Entry = {
  readonly id: EntryId
  readonly icon: EmojiChar
  readonly title: string
  readonly description: string
  readonly players: PlayerCount | null
  readonly rules: GameId | null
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

export const catalog: ReadonlyArray<Entry> = [...games, ...tools]

export const StarId = Schema.Literals([...GameId.literals, ...ToolId.literals])
export type StarId = typeof StarId.Type
