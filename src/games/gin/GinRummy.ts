import { Schema } from "effect"
import { sheetVersion } from "../GameType.ts"
import type { PlayerIds } from "../Player.ts"

// Gin Rummy: two players, a normal deck. Per hand the players only enter
// who knocked, how, and the deadwood left; the app works out who scores
// what, undercuts included, and the bonuses at the end. Pure data and
// functions, no UI.

// ---- Scoring (standard rules) -------------------------------------------------
// Change these for another variant, and bump the version in index.ts if old
// games shouldn't be scored the new way.
export const GAME_TO = 100
export const MAX_KNOCK = 10 // the most deadwood you may knock with
export const GIN_BONUS = 25
export const BIG_GIN_BONUS = 31 // gin with all 11 cards
export const UNDERCUT_BONUS = 25
export const GAME_BONUS = 100 // for winning the game; doubled on a shutout
export const LINE_BONUS = 25 // per hand won, for both players, at the end

export const HandKind = Schema.Literals(["knock", "gin", "bigGin"])
export type HandKind = typeof HandKind.Type

// One hand: someone went out, or nobody did (the stock ran out).
export const KnockHand = Schema.TaggedStruct("Knock", {
  knocker: Schema.String,
  kind: HandKind,
  // The knocker's deadwood (0 for gin), and the other player's after
  // laying off cards on the knocker's sets.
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

// Who scores what for one hand.
export const handResult = (hand: Hand, players: Ids): HandResult => {
  if (hand._tag === "Draw") return { _tag: "Draw" }
  const other = players.find((p) => p.id !== hand.knocker)?.id ?? hand.knocker
  switch (hand.kind) {
    case "gin":
      return { _tag: "Won", winnerId: hand.knocker, points: GIN_BONUS + hand.otherDeadwood, how: "gin" }
    case "bigGin":
      return { _tag: "Won", winnerId: hand.knocker, points: BIG_GIN_BONUS + hand.otherDeadwood, how: "bigGin" }
    case "knock":
      // The other player with as little deadwood or less: an undercut.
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

// Points from the hands alone, before the end bonuses.
export const points = (hands: ReadonlyArray<Hand>, players: Ids, playerId: string) =>
  results(hands, players).reduce((sum, r) => sum + (r._tag === "Won" && r.winnerId === playerId ? r.points : 0), 0)

export const handsWon = (hands: ReadonlyArray<Hand>, players: Ids, playerId: string) =>
  results(hands, players).filter((r) => r._tag === "Won" && r.winnerId === playerId).length

// The game ends once someone reaches 100 points.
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

// A player's score: just the points while playing, with the end bonuses
// once the game is over. A shutout (the loser won no hands) doubles the
// game bonus.
export const finalOf = (hands: ReadonlyArray<Hand>, players: Ids, playerId: string): Final => {
  const own = points(hands, players, playerId)
  const won = winner(hands, players)
  if (won === null) return { points: own, lineBonus: 0, gameBonus: 0, total: own }
  const lineBonus = LINE_BONUS * handsWon(hands, players, playerId)
  const shutout = players.filter((p) => p.id !== won.id).every((p) => handsWon(hands, players, p.id) === 0)
  const gameBonus = playerId === won.id ? GAME_BONUS * (shutout ? 2 : 1) : 0
  return { points: own, lineBonus, gameBonus, total: own + lineBonus + gameBonus }
}

// ---- The sheet -------------------------------------------------------------------
// Every hand, as entered; the points are worked out from them.

export const Sheet = Schema.TaggedStruct("gin", {
  version: sheetVersion,
  hands: Schema.Array(Hand)
})
export type Sheet = typeof Sheet.Type

// ---- Playing ----------------------------------------------------------------------

// What the sheet sends: a hand added, or the last one undone.
export type Action = { readonly _tag: "AddHand"; readonly hand: Hand } | { readonly _tag: "Undo" }

// No hands are added once someone has reached 100.
export const update = (sheet: Sheet, action: Action, players: PlayerIds): Sheet => {
  switch (action._tag) {
    case "AddHand":
      return winner(sheet.hands, players) === null ? { ...sheet, hands: [...sheet.hands, action.hand] } : sheet
    case "Undo":
      return { ...sheet, hands: sheet.hands.slice(0, -1) }
  }
}
