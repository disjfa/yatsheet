import { Schema } from "effect"
import { sheetVersion } from "../GameType.ts"
import { setKey } from "../records.ts"

export type Section = "upper" | "lower"

export type Category = {
  readonly id: string
  readonly label: string
  readonly section: Section
  readonly hint: string
  readonly input:
    | { readonly _tag: "count"; readonly face: number }
    | { readonly _tag: "fixed"; readonly points: number }
    | { readonly _tag: "sum" }
}

const upper = (id: string, label: string, face: number): Category => ({
  id,
  label,
  section: "upper",
  hint: `Total of all ${label.toLowerCase()}`,
  input: { _tag: "count", face }
})

export const categories: ReadonlyArray<Category> = [
  upper("ones", "Ones", 1),
  upper("twos", "Twos", 2),
  upper("threes", "Threes", 3),
  upper("fours", "Fours", 4),
  upper("fives", "Fives", 5),
  upper("sixes", "Sixes", 6),
  { id: "threeKind", label: "Three of a kind", section: "lower", hint: "Sum of all dice", input: { _tag: "sum" } },
  { id: "fourKind", label: "Four of a kind", section: "lower", hint: "Sum of all dice", input: { _tag: "sum" } },
  { id: "fullHouse", label: "Full house", section: "lower", hint: "25 points", input: { _tag: "fixed", points: 25 } },
  {
    id: "smallStraight",
    label: "Small straight",
    section: "lower",
    hint: "30 points",
    input: { _tag: "fixed", points: 30 }
  },
  {
    id: "largeStraight",
    label: "Large straight",
    section: "lower",
    hint: "40 points",
    input: { _tag: "fixed", points: 40 }
  },
  { id: "yahtzee", label: "Yahtzee", section: "lower", hint: "50 points", input: { _tag: "fixed", points: 50 } },
  { id: "chance", label: "Chance", section: "lower", hint: "Sum of all dice", input: { _tag: "sum" } }
]

export const UPPER_BONUS_THRESHOLD = 63
export const UPPER_BONUS = 35
export const EXTRA_YAHTZEE_BONUS = 100

export type Column = { readonly [category: string]: number }

const sumOf = (column: Column, section: Section) =>
  categories.filter((c) => c.section === section).reduce((sum, c) => sum + (column[c.id] ?? 0), 0)

export const totals = (column: Column, extraYahtzees: number) => {
  const upperSum = sumOf(column, "upper")
  const upperBonus = upperSum >= UPPER_BONUS_THRESHOLD ? UPPER_BONUS : 0
  const lowerSum = sumOf(column, "lower")
  const yahtzeeBonus = extraYahtzees * EXTRA_YAHTZEE_BONUS
  return {
    upperSum,
    upperBonus,
    lowerSum,
    yahtzeeBonus,
    total: upperSum + upperBonus + lowerSum + yahtzeeBonus
  }
}

export const filledCount = (column: Column) => categories.filter((c) => column[c.id] !== undefined).length

export const isColumnComplete = (column: Column) => filledCount(column) === categories.length

export const Sheet = Schema.TaggedStruct("yahtzee", {
  version: sheetVersion,
  columns: Schema.Record(Schema.String, Schema.Record(Schema.String, Schema.Number)),
  extraYahtzees: Schema.Record(Schema.String, Schema.Number)
})
export type Sheet = typeof Sheet.Type

export const totalsOf = (sheet: Sheet, playerId: string) =>
  totals(sheet.columns[playerId] ?? {}, sheet.extraYahtzees[playerId] ?? 0)

export type Action =
  | { readonly _tag: "SetScore"; readonly playerId: string; readonly category: string; readonly score: number | null }
  | { readonly _tag: "SetExtraYahtzees"; readonly playerId: string; readonly count: number }

export const update = (sheet: Sheet, action: Action): Sheet => {
  switch (action._tag) {
    case "SetScore":
      return {
        ...sheet,
        columns: {
          ...sheet.columns,
          [action.playerId]: setKey(sheet.columns[action.playerId] ?? {}, action.category, action.score)
        }
      }
    case "SetExtraYahtzees":
      return { ...sheet, extraYahtzees: { ...sheet.extraYahtzees, [action.playerId]: Math.max(0, action.count) } }
  }
}
