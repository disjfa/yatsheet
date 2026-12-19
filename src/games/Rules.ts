export type RulesTable = {
  readonly head: readonly [string, string]
  readonly rows: ReadonlyArray<readonly [string, string]>
}

export type RulesSection = {
  readonly title: string
  readonly text?: ReadonlyArray<string>
  readonly steps?: ReadonlyArray<string>
  readonly table?: RulesTable
  readonly app?: string
}

export type GameRules = {
  readonly intro: string
  readonly playersNote?: string
  readonly needs: string
  readonly sections: ReadonlyArray<RulesSection>
}
