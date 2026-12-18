import * as OhHell from "../OhHell.ts"
import type { GameRules } from "./Rules.ts"

export const ohHellRules: GameRules = {
  intro: "A trick-taking game where you have to say beforehand exactly how many tricks you'll take. Known in the Netherlands as Boerenbridge.",
  players: "2 or more, best with 3 to 6",
  needs: "A normal deck of 52 cards",
  sections: [
    {
      title: "The rounds",
      text: [
        "The first round, everyone gets as many cards as the deck allows, keeping one card back: 8 each with 6 players, 12 with 4. Each round after that has one card fewer, down to 1."
      ],
      app: "The sheet plans the rounds for you and shows how many cards to deal."
    },
    {
      title: "A round",
      steps: [
        "The dealer deals the cards and turns up the next card from the deck: its suit is trumps.",
        "Starting left of the dealer, everyone bids how many tricks they'll take. The dealer bids last.",
        "The dealer's bid may not make the bids add up to the number of cards, so someone always misses.",
        "The player left of the dealer leads. Follow suit if you can. If you can't, play any card, a trump included.",
        "The highest trump wins the trick, or the highest card of the suit that was led. The winner leads the next trick.",
        "The deal moves one seat to the left each round."
      ],
      app: "Enter the bids first: the dealer's forbidden bid is crossed out. Then enter the tricks; the sheet checks they add up."
    },
    {
      title: "Scoring",
      table: {
        head: ["Result", "Points"],
        rows: [
          ["Exactly your bid", `${OhHell.EXACT_BONUS} + ${OhHell.PER_TRICK} per trick`],
          ["A bid of 0, and no tricks", `${OhHell.roundScore(0, 0)}`],
          ["Off by one", `${OhHell.roundScore(2, 1)}`.replace("-", "−")],
          ["Off by more", `−${OhHell.PER_MISS} per trick off`]
        ]
      }
    },
    {
      title: "Winning",
      text: ["After the last round, the highest total wins."]
    }
  ]
}
