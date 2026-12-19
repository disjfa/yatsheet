import type { GameType } from "../GameType.ts"
import * as Cribbage from "./Cribbage.ts"
import { cribbageRules } from "./rules.ts"

const version = 1

export const cribbage: GameType<Cribbage.Sheet, Cribbage.Action> = {
  id: "cribbage",
  version,
  icon: "♣️",
  title: "Cribbage",
  description: "A pegging board on your phone. Race to 121, with undo.",
  players: { min: 2, max: 3 },
  rules: cribbageRules,
  freshSheet: () => ({ _tag: "cribbage", version, pegs: [] }),
  update: Cribbage.update,
  total: (sheet, _, playerId) => Cribbage.total(sheet.pegs, playerId),
  isOver: (sheet, players) => Cribbage.winner(sheet.pegs, players) !== null,
  overReason: `Someone reached ${Cribbage.WIN}.`,
  breakdown: (sheet, players) => {
    const points = players.map((p) => sheet.pegs.filter((peg) => peg.playerId === p.id).map((peg) => peg.points))
    const won = Cribbage.winner(sheet.pegs, players)
    return [
      { label: "Peg moves", values: points.map((x) => String(x.length)) },
      { label: "Biggest score", values: points.map((x) => (x.length === 0 ? "–" : String(Math.max(...x)))) },
      // Only once someone reached 121: the others below 91 are skunked.
      {
        label: "Skunked",
        values: players.map((p) => {
          if (won === null || p.id === won.id) return "–"
          const skunk = Cribbage.skunkOf(Cribbage.total(sheet.pegs, p.id))
          return skunk === "double" ? "Double" : skunk === "skunk" ? "Yes" : "No"
        })
      }
    ]
  }
}
