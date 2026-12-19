import type { Html } from "effect/ui/html"
import dice from "../emoji/1F3B2.svg"
import chequeredFlag from "../emoji/1F3C1.svg"
import trophy from "../emoji/1F3C6.svg"
import house from "../emoji/1F3E0.svg"
import memo from "../emoji/1F4DD.svg"
import pageWithCurl from "../emoji/1F4C3.svg"
import spiralNotepad from "../emoji/1F5D2.svg"
import shrug from "../emoji/1F937.svg"
import gold from "../emoji/1F947.svg"
import silver from "../emoji/1F948.svg"
import bronze from "../emoji/1F949.svg"
import info from "../emoji/2139.svg"
import stopwatch from "../emoji/23F1.svg"
import spade from "../emoji/2660.svg"
import club from "../emoji/2663.svg"
import heart from "../emoji/2665.svg"
import play from "../emoji/25B6.svg"

// Emoji drawn with OpenMoji (https://openmoji.org, CC BY-SA 4.0), so they
// look the same on every phone. The SVGs are copied from the `openmoji`
// package into src/emoji/, named by code point: to add one, copy
// node_modules/openmoji/color/svg/<CODE>.svg there and list it here.
const urls = {
  "🎲": dice,
  "🏁": chequeredFlag,
  "🏆": trophy,
  "🏠": house,
  "📝": memo,
  "📃": pageWithCurl,
  "🗒️": spiralNotepad,
  "🤷": shrug,
  "🥇": gold,
  "🥈": silver,
  "🥉": bronze,
  "ℹ️": info,
  "⏱️": stopwatch,
  "▶": play,
  "♠️": spade,
  "♣️": club,
  "♥️": heart
} as const

export type EmojiChar = keyof typeof urls

// An emoji a bit bigger than the text around it (OpenMoji leaves a margin
// inside each SVG). Most are decoration, so the alt text is empty unless a
// `label` is given.
export const Emoji = <M>(h: Html.H<M>, char: EmojiChar, label = "") =>
  h.img
    .attr("src", urls[char])
    .attr("alt", label)
    .attr("draggable", "false")
    .class("inline-block size-[1.5em] shrink-0 align-[-0.4em]")
