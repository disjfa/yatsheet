import * as Cribbage from "../Cribbage.ts"
import type { GameRules } from "./Rules.ts"

export const cribbageRules: GameRules = {
  intro: `A race to ${Cribbage.WIN} points, pegged on a board: score while playing your cards, then again for what's in your hand.`,
  players: "2 or 3",
  needs: "A normal deck of 52 cards. The app is the board.",
  sections: [
    {
      title: "Card values",
      text: ["Ace is 1, 2 to 10 count their number, jack, queen and king are 10."]
    },
    {
      title: "The deal",
      steps: [
        "Deal 6 cards each (with 3 players: 5 each, and 1 card from the deck goes to the crib).",
        "Everyone puts 2 cards face down into the crib (with 3 players: 1). The crib belongs to the dealer.",
        "The other player cuts the deck, and the dealer turns up the top card: the starter.",
        "Is the starter a jack? The dealer pegs 2."
      ]
    },
    {
      title: "The play",
      text: [
        "Take turns laying a card face up and saying the running total, starting with the player left of the dealer. The total may not go over 31. Can't play? Say \"go\". After 31 or a go, start again from 0."
      ],
      table: {
        head: ["While playing", "Points"],
        rows: [
          ["The total reaches 15", "2"],
          ["The total reaches 31", "2"],
          ["A pair with the card before", "2"],
          ["Three of a kind in a row", "6"],
          ["Four of a kind in a row", "12"],
          ["A run of 3 or more, in any order", "1 per card"],
          ["Go: the last card before a restart", "1"],
          ["The last card of the play", "1"]
        ]
      },
      app: "Tap +1 to +6."
    },
    {
      title: "The show",
      text: [
        "Each hand counts its 4 cards plus the starter. The player left of the dealer counts first, then the dealer's hand, then the crib."
      ],
      table: {
        head: ["In a hand", "Points"],
        rows: [
          ["Each different set of cards adding up to 15", "2"],
          ["Each pair", "2"],
          ["Each run of 3 or more", "1 per card"],
          ["Flush: 4 cards of one suit in the hand", "4, or 5 with the starter"],
          ["Flush in the crib (all 5 cards)", "5"],
          ["Nobs: the jack of the starter's suit", "1"]
        ]
      },
      app: "Type each count in Hand or crib. The best possible hand is 29."
    },
    {
      title: "Winning",
      text: [
        `The first to reach ${Cribbage.WIN} wins, right away, even in the middle of the play or the counting. That's why the counting order matters.`,
        `Below ${Cribbage.SKUNK_LINE} when someone wins: skunked. Below ${Cribbage.DOUBLE_SKUNK_LINE}: double skunked.`
      ],
      app: "Made a mistake? Undo takes back the last move."
    }
  ]
}
