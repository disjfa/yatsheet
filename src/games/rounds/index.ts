import type { GameType } from "../GameType.ts"
import * as Rounds from "./Rounds.ts"
import { roundsRules } from "./rules.ts"

const version = 1

export const rounds: GameType<Rounds.Sheet, Rounds.Action> = {
  id: "rounds",
  version,
  icon: "🗒️",
  title: "Simple rounds",
  description: "Any game. Enter points each round, the totals add up.",
  players: { min: 1, max: 12 },
  rules: roundsRules,
  freshSheet: () => ({ _tag: "rounds", version, rounds: [{}] }),
  update: Rounds.update,
  total: (sheet, _, playerId) => Rounds.total(sheet.rounds, playerId),
  // Simple rounds end whenever the players say so.
  isOver: () => false,
  overReason: "The game is done.",
  breakdown: (sheet, players) =>
    Rounds.played(sheet.rounds).map((round, i) => ({
      label: `Round ${i + 1}`,
      values: players.map((p) => (round[p.id] === undefined ? "–" : String(round[p.id])))
    })),
  finished: (sheet) => ({ ...sheet, rounds: Rounds.played(sheet.rounds) })
}
