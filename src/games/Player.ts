import { Schema } from "effect"

// A player in a game. Ids, not names, tie scores to players: names can repeat.
export const Player = Schema.Struct({ id: Schema.String, name: Schema.String })
export type Player = typeof Player.Type

// Players as scoring code needs them: only the ids.
export type PlayerIds = ReadonlyArray<{ readonly id: string }>

// How many players something takes, both ends included.
export type PlayerCount = { readonly min: number; readonly max: number }

// "2", "2–3", "1–12".
export const playersRange = ({ min, max }: PlayerCount): string => (min === max ? `${min}` : `${min}–${max}`)

// "1 player", "2 players", "2–3 players".
export const playersLabel = (count: PlayerCount): string =>
  `${playersRange(count)} ${count.max === 1 ? "player" : "players"}`
