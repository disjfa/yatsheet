import type { GameRules } from "./Rules.ts"

// Simple rounds is a sheet for any game, so it explains the sheet.
export const roundsRules: GameRules = {
  intro: "A score sheet for any game that's played in rounds: card games, board games, quizzes.",
  players: "1 or more",
  needs: "Whatever your game needs",
  sections: [
    {
      title: "Using the sheet",
      steps: [
        "Each round, type everyone's points in the open row.",
        "Once everyone has a score, a new row appears below.",
        "Type 0 for no points. Negative points work too: type a minus sign first."
      ],
      app: "The totals and the leaderboard add up as you type."
    },
    {
      title: "Fixing and finishing",
      text: [
        "Tap a round number to remove that round.",
        "Who wins and when the game ends is up to you: tap Finish game when you're done."
      ]
    }
  ]
}
