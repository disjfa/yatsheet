import type { GameType } from "../GameType.ts"
import { yahtzeeRules } from "./rules.ts"
import * as Yahtzee from "./Yahtzee.ts"

const version = 1

export const yahtzee: GameType<Yahtzee.Sheet, Yahtzee.Action> = {
  id: "yahtzee",
  version,
  icon: "🎲",
  title: "Yahtzee",
  description: "The full scorecard with upper bonus and extra Yahtzees.",
  players: { min: 1, max: 12 },
  rules: yahtzeeRules,
  freshSheet: () => ({ _tag: "yahtzee", version, columns: {}, extraYahtzees: {} }),
  update: Yahtzee.update,
  total: (sheet, _, playerId) => Yahtzee.totalsOf(sheet, playerId).total,
  isOver: (sheet, players) => players.every((p) => Yahtzee.isColumnComplete(sheet.columns[p.id] ?? {})),
  overReason: "Every scorecard is full.",
  breakdown: (sheet, players) => {
    const t = players.map((p) => Yahtzee.totalsOf(sheet, p.id))
    return [
      { label: "Upper", values: t.map((x) => String(x.upperSum)) },
      { label: "Upper bonus", values: t.map((x) => String(x.upperBonus)) },
      { label: "Lower", values: t.map((x) => String(x.lowerSum)) },
      { label: "Extra Yahtzees", values: t.map((x) => String(x.yahtzeeBonus)) }
    ]
  }
}
