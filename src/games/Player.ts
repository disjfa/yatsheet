import { Schema } from "effect"

export const Player = Schema.Struct({ id: Schema.String, name: Schema.String })
export type Player = typeof Player.Type

export type PlayerIds = ReadonlyArray<{ readonly id: string }>

export type PlayerCount = { readonly min: number; readonly max: number }

export const playersRange = ({ min, max }: PlayerCount): string => (min === max ? `${min}` : `${min}–${max}`)

export const playersLabel = (count: PlayerCount): string =>
  `${playersRange(count)} ${count.max === 1 ? "player" : "players"}`
