import type { GameType } from "../GameType.ts"
import * as OhHell from "./OhHell.ts"
import { ohHellRules } from "./rules.ts"

// 2 = rounds start at the most cards and go down (was 1 up to 7 and back).
const version = 2

export const ohhell: GameType<OhHell.Sheet, OhHell.Action> = {
  id: "ohhell",
  version,
  icon: "♠️",
  title: "Oh Hell",
  description: "Boerenbridge with a normal deck. Bid your tricks, score only if you hit it.",
  players: { min: 2, max: 12 },
  rules: ohHellRules,
  freshSheet: (players) => ({
    _tag: "ohhell",
    version,
    rounds: OhHell.roundPlan(players.length).map(OhHell.emptyRound)
  }),
  update: OhHell.update,
  total: (sheet, _, playerId) => OhHell.total(sheet.rounds, playerId),
  isOver: (sheet, players) => OhHell.currentRound(sheet.rounds, players) === -1,
  overReason: "All rounds are played.",
  // Rounds that were played; a game finished early leaves the rest out.
  breakdown: (sheet, players) =>
    sheet.rounds
      .map((round, i) => ({ round, label: `${i + 1} · ${round.cards} ${round.cards === 1 ? "card" : "cards"}` }))
      .filter(({ round }) => Object.keys(round.tricks).length > 0)
      .map(({ round, label }) => ({
        label,
        values: players.map((p) => {
          const score = OhHell.scoreOf(round, p.id)
          return score === null ? "–" : String(score)
        })
      }))
}
