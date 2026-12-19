import { Effect, Schema } from "effect"
import type { EmojiChar } from "../components/Emoji.ts"
import type { Player, PlayerCount } from "./Player.ts"
import type { GameRules } from "./Rules.ts"

// What makes a game type. Each one lives in its own folder under
// src/games/<id>/: its scoring, its rules, its score sheet, and an index.ts
// that puts them together as a GameType. registry.ts lists them all.
//
// `S` is the game's sheet: what's saved while playing. Its `_tag` is the
// game's id, the same one that's in URLs, stars and saved games. `A` is
// what can happen on the sheet while playing: the game's own actions, which
// its score sheet sends and `update` applies.

export type SheetBase = { readonly _tag: string; readonly version: number }

// One row of the results breakdown: a label and a value per player.
export type BreakdownRow = { readonly label: string; readonly values: ReadonlyArray<string> }

export type GameType<S extends SheetBase, A = unknown> = {
  readonly id: S["_tag"]
  // The version of this game's scoring and sheet. Bump it when they change
  // in a way older games can't follow: saved games of this type are then
  // dropped on the next load, and all other games are kept.
  readonly version: number

  // ---- On Home, New game and the rules page -------------------------------------
  readonly icon: EmojiChar
  readonly title: string
  readonly description: string
  // How many players can start it.
  readonly players: PlayerCount
  readonly rules: GameRules

  // ---- Scoring: pure functions over the sheet ---------------------------------------
  // The sheet a new game starts with, stamped with `version`.
  readonly freshSheet: (players: ReadonlyArray<Player>) => S
  // Applies one of the game's actions to its sheet. Pure: the store calls
  // it with the latest sheet.
  readonly update: (sheet: S, action: A, players: ReadonlyArray<Player>) => S
  readonly total: (sheet: S, players: ReadonlyArray<Player>, playerId: string) => number
  // Some games end by themselves (a full scorecard, 121 on the board); the
  // players can always finish early.
  readonly isOver: (sheet: S, players: ReadonlyArray<Player>) => boolean
  // Why it's over, for the "Game over!" bar.
  readonly overReason: string
  // How the totals came about, for the results page.
  readonly breakdown: (sheet: S, players: ReadonlyArray<Player>) => ReadonlyArray<BreakdownRow>
  // Tidies the sheet when the game is saved to history, e.g. drops empty rows.
  readonly finished?: (sheet: S) => S
}

// The `version` field of every sheet. Games saved before versions existed
// count as version 1.
export const sheetVersion = Schema.Number.pipe(Schema.withDecodingDefaultKey(Effect.succeed(1)))
