import type { GameType } from "../GameType.ts"
import * as GinRummy from "./GinRummy.ts"
import { ginRules } from "./rules.ts"

const version = 1

export const gin: GameType<GinRummy.Sheet, GinRummy.Action> = {
  id: "gin",
  version,
  icon: "♥️",
  title: "Gin Rummy",
  description: "Two players. Enter who knocked and the deadwood; undercuts and bonuses add up.",
  players: { min: 2, max: 2 },
  rules: ginRules,
  freshSheet: () => ({ _tag: "gin", version, hands: [] }),
  update: GinRummy.update,
  total: (sheet, players, playerId) => GinRummy.finalOf(sheet.hands, players, playerId).total,
  isOver: (sheet, players) => GinRummy.winner(sheet.hands, players) !== null,
  overReason: `Someone reached ${GinRummy.GAME_TO}. The bonuses are added.`,
  breakdown: (sheet, players) => {
    const finals = players.map((p) => GinRummy.finalOf(sheet.hands, players, p.id))
    return [
      { label: "Hands won", values: players.map((p) => String(GinRummy.handsWon(sheet.hands, players, p.id))) },
      { label: "Points", values: finals.map((f) => String(f.points)) },
      { label: `Line bonus (${GinRummy.LINE_BONUS} a hand)`, values: finals.map((f) => String(f.lineBonus)) },
      { label: "Game bonus", values: finals.map((f) => String(f.gameBonus)) }
    ]
  }
}
