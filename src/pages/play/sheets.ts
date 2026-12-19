import type { Html } from "effect/ui/html"
import { CribbageSheet } from "../../games/cribbage/CribbageSheet.ts"
import { GinRummySheet } from "../../games/gin/GinRummySheet.ts"
import { OhHellSheet } from "../../games/ohhell/OhHellSheet.ts"
import type { GameId } from "../../games/registry.ts"
import { RoundsSheet } from "../../games/rounds/RoundsSheet.ts"
import { YahtzeeSheet } from "../../games/yahtzee/YahtzeeSheet.ts"

// The score sheet of each game type, by id. Kept apart from the game types
// themselves (registry.ts), so their scoring stays free of UI code. A new
// game type won't type-check until its sheet is here.
const sheets = {
  rounds: RoundsSheet,
  yahtzee: YahtzeeSheet,
  ohhell: OhHellSheet,
  cribbage: CribbageSheet,
  gin: GinRummySheet
} satisfies { readonly [K in GameId]: unknown }

// The sheet for a game type. Each sheet is a component that reads the store
// itself; it's keyed on the id, so switching games starts a fresh one.
export const ScoreSheet = <M>(h: Html.H<M>, id: GameId) => sheets[id](h, { key: id })
