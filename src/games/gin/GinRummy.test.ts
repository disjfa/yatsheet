import { describe, expect, it } from "vite-plus/test"
import * as GinRummy from "./GinRummy.ts"

const players = [{ id: "a" }, { id: "b" }]
const knock = (knocker: string, knockerDeadwood: number, otherDeadwood: number): GinRummy.Hand => ({
  _tag: "Knock",
  knocker,
  kind: "knock",
  knockerDeadwood,
  otherDeadwood
})
const gin = (knocker: string, otherDeadwood: number, kind: "gin" | "bigGin" = "gin"): GinRummy.Hand => ({
  _tag: "Knock",
  knocker,
  kind,
  knockerDeadwood: 0,
  otherDeadwood
})

describe("handResult", () => {
  it("a knock scores the difference in deadwood", () => {
    expect(GinRummy.handResult(knock("a", 5, 20), players)).toEqual({
      _tag: "Won",
      winnerId: "a",
      points: 15,
      how: "knock"
    })
  })

  it("an undercut: the other player scores the difference plus the bonus, also on a tie", () => {
    expect(GinRummy.handResult(knock("a", 8, 6), players)).toEqual({
      _tag: "Won",
      winnerId: "b",
      points: 2 + GinRummy.UNDERCUT_BONUS,
      how: "undercut"
    })
    expect(GinRummy.handResult(knock("a", 7, 7), players)).toMatchObject({
      winnerId: "b",
      points: GinRummy.UNDERCUT_BONUS
    })
  })

  it("gin and big gin score their bonus plus the other's deadwood", () => {
    expect(GinRummy.handResult(gin("b", 30), players)).toMatchObject({ winnerId: "b", points: GinRummy.GIN_BONUS + 30 })
    expect(GinRummy.handResult(gin("b", 30, "bigGin"), players)).toMatchObject({ points: GinRummy.BIG_GIN_BONUS + 30 })
  })

  it("a draw scores nothing", () => {
    expect(GinRummy.handResult({ _tag: "Draw" }, players)).toEqual({ _tag: "Draw" })
  })
})

describe("the end of the game", () => {
  it("has no winner and no bonuses below 100", () => {
    const hands = [knock("a", 2, 50), knock("b", 0, 40)]
    expect(GinRummy.winner(hands, players)).toBeNull()
    expect(GinRummy.finalOf(hands, players, "a")).toEqual({ points: 48, lineBonus: 0, gameBonus: 0, total: 48 })
  })

  it("adds the line bonus for everyone and the game bonus for the winner", () => {
    const hands = [knock("a", 2, 50), knock("b", 0, 40), knock("a", 0, 60)]
    expect(GinRummy.winner(hands, players)?.id).toBe("a")
    expect(GinRummy.finalOf(hands, players, "a")).toEqual({
      points: 108,
      lineBonus: 2 * GinRummy.LINE_BONUS,
      gameBonus: GinRummy.GAME_BONUS,
      total: 108 + 2 * GinRummy.LINE_BONUS + GinRummy.GAME_BONUS
    })
    expect(GinRummy.finalOf(hands, players, "b")).toEqual({
      points: 40,
      lineBonus: GinRummy.LINE_BONUS,
      gameBonus: 0,
      total: 65
    })
  })

  it("doubles the game bonus on a shutout", () => {
    const hands = [gin("a", 75)]
    expect(GinRummy.finalOf(hands, players, "a").gameBonus).toBe(2 * GinRummy.GAME_BONUS)
  })
})
