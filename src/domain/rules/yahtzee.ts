import * as Yahtzee from "../Yahtzee.ts"
import type { GameRules } from "./Rules.ts"

const rowsFor = (section: Yahtzee.Section) =>
  Yahtzee.categories.filter((c) => c.section === section).map((c) => [c.label, c.hint] as const)

export const yahtzeeRules: GameRules = {
  intro: "Roll five dice, aim for combinations, and fill every box on your scorecard.",
  players: "1 or more",
  needs: "5 dice",
  sections: [
    {
      title: "A turn",
      steps: [
        "Roll all five dice.",
        "Keep any dice you like and roll the rest again, up to three rolls in total.",
        "Fill in one empty box with the score of your dice. If nothing fits, scratch a box: it scores 0.",
        "Every box is filled once, so after 13 turns the scorecard is full."
      ]
    },
    {
      title: "Upper section",
      table: { head: ["Box", "Scores"], rows: rowsFor("upper") },
      text: [`${Yahtzee.UPPER_BONUS_THRESHOLD} or more in the upper section scores a bonus of ${Yahtzee.UPPER_BONUS}.`]
    },
    {
      title: "Lower section",
      table: { head: ["Box", "Scores"], rows: rowsFor("lower") },
      text: [
        "Full house: three of one kind and two of another. Small straight: four in a row. Large straight: five in a row."
      ]
    },
    {
      title: "Extra Yahtzees",
      text: [
        `Once your Yahtzee box scores 50, every other Yahtzee you roll is worth ${Yahtzee.EXTRA_YAHTZEE_BONUS} more. You still fill in a box as usual that turn.`
      ],
      app: "Count them in the Extra Yahtzees row."
    },
    {
      title: "Winning",
      text: ["When every scorecard is full, the highest total wins."],
      app: "Pick a score from the list, or tap a fixed box (like Full house) to switch between its points, scratched, and empty. The bonus and totals add up by themselves."
    }
  ]
}
