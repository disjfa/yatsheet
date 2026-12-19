import { Effect, Schema } from "effect"
import type { EmojiChar } from "../components/Emoji.ts"
import type { Player, PlayerCount } from "./Player.ts"
import type { GameRules } from "./Rules.ts"

export type SheetBase = { readonly _tag: string; readonly version: number }

export type BreakdownRow = { readonly label: string; readonly values: ReadonlyArray<string> }

export type GameType<S extends SheetBase, A = unknown> = {
  readonly id: S["_tag"]
  readonly version: number

  readonly icon: EmojiChar
  readonly title: string
  readonly description: string
  readonly players: PlayerCount
  readonly rules: GameRules

  readonly freshSheet: (players: ReadonlyArray<Player>) => S
  readonly update: (sheet: S, action: A, players: ReadonlyArray<Player>) => S
  readonly total: (sheet: S, players: ReadonlyArray<Player>, playerId: string) => number
  readonly isOver: (sheet: S, players: ReadonlyArray<Player>) => boolean
  readonly overReason: string
  readonly breakdown: (sheet: S, players: ReadonlyArray<Player>) => ReadonlyArray<BreakdownRow>
  readonly finished?: (sheet: S) => S
  readonly ownStandings?: boolean
}

export const sheetVersion = Schema.Number.pipe(Schema.withDecodingDefaultKey(Effect.succeed(1)))
