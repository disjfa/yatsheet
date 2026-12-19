import type { Html } from "effect/ui/html"
import { CribbageSheet } from "../../games/cribbage/CribbageSheet.ts"
import { GinRummySheet } from "../../games/gin/GinRummySheet.ts"
import { OhHellSheet } from "../../games/ohhell/OhHellSheet.ts"
import type { GameId } from "../../games/registry.ts"
import { RoundsSheet } from "../../games/rounds/RoundsSheet.ts"
import { YahtzeeSheet } from "../../games/yahtzee/YahtzeeSheet.ts"

const sheets = {
  rounds: RoundsSheet,
  yahtzee: YahtzeeSheet,
  ohhell: OhHellSheet,
  cribbage: CribbageSheet,
  gin: GinRummySheet
} satisfies { readonly [K in GameId]: unknown }

export const ScoreSheet = <M>(h: Html.H<M>, id: GameId) => sheets[id](h, { key: id })
