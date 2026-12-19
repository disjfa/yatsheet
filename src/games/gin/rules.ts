import * as GinRummy from "./GinRummy.ts"
import type { GameRules } from "../Rules.ts"

export const ginRules: GameRules = {
  intro: "Make sets and runs from your ten cards, and go out before your opponent does. The first to 100 wins.",
  needs: "A normal deck of 52 cards",
  sections: [
    {
      title: "Card values",
      text: ["Ace is 1, 2 to 10 count their number, jack, queen and king are 10."]
    },
    {
      title: "Melds and deadwood",
      text: [
        "A set is 3 or 4 cards of the same rank. A run is 3 or more cards in a row of the same suit (ace is low: A-2-3, not Q-K-A).",
        "Deadwood is every card that isn't in a set or run. Its value is what you're left with."
      ]
    },
    {
      title: "A hand",
      steps: [
        "Deal 10 cards each, and turn up the next card to start the discard pile.",
        "On your turn, take the top card of the stock or the discard pile, then discard one card.",
        `Once your deadwood is ${GinRummy.MAX_KNOCK} or less, you may knock: lay down your melds and your deadwood.`,
        "With no deadwood at all, you go gin.",
        "After a knock, the other player lays down their melds too, and may lay off cards on the knocker's melds. That's not allowed after gin.",
        "If only two cards are left in the stock and nobody went out, the hand is a draw: nobody scores."
      ],
      app: "Pick who knocked and how, and type both deadwood counts: the sheet works out who scores."
    },
    {
      title: "Scoring a hand",
      table: {
        head: ["Result", "Points"],
        rows: [
          ["Knock, with less deadwood", "The difference, to the knocker"],
          [
            "Undercut: the other has as little deadwood or less",
            `The difference + ${GinRummy.UNDERCUT_BONUS}, to the other player`
          ],
          ["Gin", `${GinRummy.GIN_BONUS} + the other's deadwood`],
          ["Big gin: all 11 cards in melds, after drawing", `${GinRummy.BIG_GIN_BONUS} + the other's deadwood`],
          ["Draw", "Nothing"]
        ]
      }
    },
    {
      title: "Winning",
      text: [`The first to reach ${GinRummy.GAME_TO} points wins the game. Then the bonuses are added:`],
      table: {
        head: ["Bonus", "Points"],
        rows: [
          ["Winning the game", String(GinRummy.GAME_BONUS)],
          ["Every hand won, for both players", String(GinRummy.LINE_BONUS)],
          ["Shutout: the loser won no hands", `The game bonus doubles: ${GinRummy.GAME_BONUS * 2}`]
        ]
      },
      app: "The bonuses are added by themselves when someone reaches 100."
    }
  ]
}
