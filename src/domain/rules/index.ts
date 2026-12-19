import type { PresetId } from "../Game.ts"
import { cribbageRules } from "./cribbage.ts"
import { ginRules } from "./gin.ts"
import { ohHellRules } from "./ohhell.ts"
import type { GameRules } from "./Rules.ts"
import { roundsRules } from "./rounds.ts"
import { yahtzeeRules } from "./yahtzee.ts"

// Every game type has a rules page. A new game type won't type-check until
// it has one here.
export const rulesFor: { readonly [P in PresetId]: GameRules } = {
  rounds: roundsRules,
  yahtzee: yahtzeeRules,
  ohhell: ohHellRules,
  cribbage: cribbageRules,
  gin: ginRules
}

export type { GameRules, RulesSection, RulesTable } from "./Rules.ts"
