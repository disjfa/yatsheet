import { describe, expect, it } from "vite-plus/test"
import * as Yahtzee from "./Yahtzee.ts"

// Three of each face: exactly 63 in the upper section.
const upper63 = { ones: 3, twos: 6, threes: 9, fours: 12, fives: 15, sixes: 18 }

describe("totals", () => {
  it("adds the upper bonus from 63", () => {
    expect(Yahtzee.totals(upper63, 0)).toMatchObject({ upperSum: 63, upperBonus: Yahtzee.UPPER_BONUS })
    expect(Yahtzee.totals({ ...upper63, sixes: 12 }, 0).upperBonus).toBe(0)
  })

  it("adds the lower section and the extra Yahtzees", () => {
    const column = { ...upper63, yahtzee: 50, chance: 20 }
    expect(Yahtzee.totals(column, 2)).toEqual({
      upperSum: 63,
      upperBonus: Yahtzee.UPPER_BONUS,
      lowerSum: 70,
      yahtzeeBonus: 2 * Yahtzee.EXTRA_YAHTZEE_BONUS,
      total: 63 + Yahtzee.UPPER_BONUS + 70 + 2 * Yahtzee.EXTRA_YAHTZEE_BONUS
    })
  })
})

describe("a column", () => {
  it("is complete when all 13 boxes are filled, scratched ones included", () => {
    const full = Object.fromEntries(Yahtzee.categories.map((c) => [c.id, 0]))
    expect(Yahtzee.categories).toHaveLength(13)
    expect(Yahtzee.isColumnComplete(full)).toBe(true)
    const { chance: _, ...missingOne } = full
    expect(Yahtzee.filledCount(missingOne)).toBe(12)
    expect(Yahtzee.isColumnComplete(missingOne)).toBe(false)
  })
})
