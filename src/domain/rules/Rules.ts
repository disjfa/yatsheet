// How a game's rules page is put together. Short on purpose: a reminder at
// the table, not a rule book. Each game's rules live next to its scoring
// code and take their numbers from it, so the page always matches the app.

export type RulesTable = {
  readonly head: readonly [string, string]
  readonly rows: ReadonlyArray<readonly [string, string]>
}

// Shown in this order: text, steps, table, app.
export type RulesSection = {
  readonly title: string
  readonly text?: ReadonlyArray<string>
  // Steps in order.
  readonly steps?: ReadonlyArray<string>
  readonly table?: RulesTable
  // Where the app comes in.
  readonly app?: string
}

export type GameRules = {
  readonly intro: string
  // The player count comes from the game's preset; this adds to it,
  // e.g. "best with 3 to 6".
  readonly playersNote?: string
  readonly needs: string
  readonly sections: ReadonlyArray<RulesSection>
}
