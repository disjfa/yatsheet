import { Schema } from "effect"
import { sheetVersion } from "../GameType.ts"
import type { PlayerIds } from "../Player.ts"

export const GAME_TO = 100
export const MAX_KNOCK = 10
export const GIN_BONUS = 25
export const BIG_GIN_BONUS = 31
export const UNDERCUT_BONUS = 25
export const GAME_BONUS = 100
export const LINE_BONUS = 25

export const HandKind = Schema.Literals(["knock", "gin", "bigGin"])
export type HandKind = typeof HandKind.Type

export const KnockHand = Schema.TaggedStruct("Knock", {
  knocker: Schema.String,
  kind: HandKind,
  knockerDeadwood: Schema.Number,
  otherDeadwood: Schema.Number
})
export const DrawHand = Schema.TaggedStruct("Draw", {})
export const Hand = Schema.Union([KnockHand, DrawHand])
export type Hand = typeof Hand.Type

export type HandResult =
  | { readonly _tag: "Won"; readonly winnerId: string; readonly points: number; readonly how: HandKind | "undercut" }
  | { readonly _tag: "Draw" }

type Ids = PlayerIds

export const handResult = (hand: Hand, players: Ids): HandResult => {
  if (hand._tag === "Draw") return { _tag: "Draw" }
  const other = players.find((p) => p.id !== hand.knocker)?.id ?? hand.knocker
  switch (hand.kind) {
    case "gin":
      return { _tag: "Won", winnerId: hand.knocker, points: GIN_BONUS + hand.otherDeadwood, how: "gin" }
    case "bigGin":
      return { _tag: "Won", winnerId: hand.knocker, points: BIG_GIN_BONUS + hand.otherDeadwood, how: "bigGin" }
    case "knock":
      return hand.knockerDeadwood < hand.otherDeadwood
        ? { _tag: "Won", winnerId: hand.knocker, points: hand.otherDeadwood - hand.knockerDeadwood, how: "knock" }
        : {
            _tag: "Won",
            winnerId: other,
            points: hand.knockerDeadwood - hand.otherDeadwood + UNDERCUT_BONUS,
            how: "undercut"
          }
  }
}

const results = (hands: ReadonlyArray<Hand>, players: Ids) => hands.map((hand) => handResult(hand, players))

export const points = (hands: ReadonlyArray<Hand>, players: Ids, playerId: string) =>
  results(hands, players).reduce((sum, r) => sum + (r._tag === "Won" && r.winnerId === playerId ? r.points : 0), 0)

export const handsWon = (hands: ReadonlyArray<Hand>, players: Ids, playerId: string) =>
  results(hands, players).filter((r) => r._tag === "Won" && r.winnerId === playerId).length

export const winner = <P extends { readonly id: string }>(
  hands: ReadonlyArray<Hand>,
  players: ReadonlyArray<P>
): P | null => players.find((p) => points(hands, players, p.id) >= GAME_TO) ?? null

export type Final = {
  readonly points: number
  readonly lineBonus: number
  readonly gameBonus: number
  readonly total: number
}

export const finalOf = (hands: ReadonlyArray<Hand>, players: Ids, playerId: string): Final => {
  const own = points(hands, players, playerId)
  const won = winner(hands, players)
  if (won === null) return { points: own, lineBonus: 0, gameBonus: 0, total: own }
  const lineBonus = LINE_BONUS * handsWon(hands, players, playerId)
  const shutout = players.filter((p) => p.id !== won.id).every((p) => handsWon(hands, players, p.id) === 0)
  const gameBonus = playerId === won.id ? GAME_BONUS * (shutout ? 2 : 1) : 0
  return { points: own, lineBonus, gameBonus, total: own + lineBonus + gameBonus }
}

export const Sheet = Schema.TaggedStruct("gin", {
  version: sheetVersion,
  hands: Schema.Array(Hand)
})
export type Sheet = typeof Sheet.Type

export type Action = { readonly _tag: "AddHand"; readonly hand: Hand } | { readonly _tag: "Undo" }

export const update = (sheet: Sheet, action: Action, players: PlayerIds): Sheet => {
  switch (action._tag) {
    case "AddHand":
      return winner(sheet.hands, players) === null ? { ...sheet, hands: [...sheet.hands, action.hand] } : sheet
    case "Undo":
      return { ...sheet, hands: sheet.hands.slice(0, -1) }
  }
}
