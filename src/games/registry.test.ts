import { describe, expect, it } from "vite-plus/test"
import { catalog, StarId } from "../catalog.ts"
import { Game, readSavedState } from "./Game.ts"
import { allGameTypes, GameId, gameTypes } from "./registry.ts"

// What every game type has to live up to. A new game type is checked here
// without writing a test of its own.

const playersFor = (count: number) => Array.from({ length: count }, (_, i) => ({ id: `p${i}`, name: `P${i}` }))

describe.each(allGameTypes.map((g) => [g.id, g] as const))("%s", (id, gameType) => {
  it("is listed under its own id", () => {
    expect(gameTypes[id as GameId]).toBe(gameType)
  })

  it("takes at least one player, and no more than it can", () => {
    expect(gameType.players.min).toBeGreaterThanOrEqual(1)
    expect(gameType.players.max).toBeGreaterThanOrEqual(gameType.players.min)
  })

  it("has its title, description and rules", () => {
    expect(gameType.title).not.toBe("")
    expect(gameType.description).not.toBe("")
    expect(gameType.rules.intro).not.toBe("")
    expect(gameType.rules.sections.length).toBeGreaterThan(0)
  })

  // At both ends of its player count.
  it.each([gameType.players.min, gameType.players.max])(
    "starts with %i players: saved, read back, all at 0",
    (count) => {
      const players = playersFor(count)
      const sheet = gameType.freshSheet(players)
      expect(sheet._tag).toBe(id)
      expect(sheet.version).toBe(gameType.version)
      const game: typeof Game.Type = { id: "g", title: "t", players, sheet, startedAt: 0, finishedAt: null }
      expect(readSavedState(JSON.parse(JSON.stringify({ current: game, history: [] }))).current).toEqual(game)
      for (const p of players) expect(gameType.total(sheet, players, p.id)).toBe(0)
      expect(gameType.isOver(sheet, players)).toBe(false)
    }
  )

  it("has breakdown rows with unique labels and a value per player", () => {
    const players = playersFor(gameType.players.min)
    const rows = gameType.breakdown(gameType.freshSheet(players), players)
    expect(new Set(rows.map((r) => r.label)).size).toBe(rows.length)
    for (const row of rows) expect(row.values).toHaveLength(players.length)
  })
})

describe("the catalog", () => {
  it("lists every game type and tool once, and all of them can be starred", () => {
    const ids = catalog.map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual(expect.arrayContaining([...GameId.literals]))
    expect([...ids].sort()).toEqual([...StarId.literals].sort())
  })
})
