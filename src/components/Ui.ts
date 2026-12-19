import type { Html } from "effect/ui/html"
import { Emoji } from "./Emoji.ts"

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost"

const buttonBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-[4px] px-4 py-2.5 text-sm font-bold " +
  "transition select-none cursor-pointer " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 " +
  "disabled:pointer-events-none disabled:opacity-40"

const buttonVariants: Record<ButtonVariant, string> = {
  primary: "brutal bg-hot text-zinc-950 hover:brightness-105",
  secondary: "brutal bg-pop text-zinc-950 hover:brightness-105",
  danger: "brutal bg-red-700 text-white hover:brightness-110",
  ghost:
    "text-zinc-600 dark:text-zinc-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-zinc-950 dark:hover:text-white"
}

export const buttonClass = (variant: ButtonVariant = "secondary") => `${buttonBase} ${buttonVariants[variant]}`

export const Button = <M>(h: Html.H<M>, variant: ButtonVariant = "secondary") =>
  h.button.attr("type", "button").class(buttonClass(variant))

export const TextInput = <M>(h: Html.H<M>) =>
  h.input.class(
    "brutal-sm w-full min-h-11 bg-white dark:bg-zinc-900 px-4 py-2.5 text-base font-medium text-zinc-900 dark:text-zinc-100 " +
      "placeholder:text-zinc-500 focus:bg-pop/40 dark:focus:bg-zinc-800 focus:shadow-[4px_4px_0_0_var(--color-hot)] focus:outline-none"
  )

export const Card = <M>(h: Html.H<M>) => h.div.class("brutal bg-white p-6 dark:bg-zinc-900")

export const Alert = <M>(h: Html.H<M>) =>
  h.p.attr("role", "alert").class("brutal-sm bg-hot px-4 py-2.5 text-sm font-bold text-zinc-950")

export const Chip = <M>(h: Html.H<M>) =>
  h.span.class(
    "inline-flex items-center gap-1 rounded-[4px] border-2 border-[var(--ink)] bg-pop px-2 py-0.5 text-xs font-bold text-zinc-950"
  )

export const medal = <M>(h: Html.H<M>, rank: number) =>
  rank === 1
    ? Emoji(h, "🥇", "1st")
    : rank === 2
      ? Emoji(h, "🥈", "2nd")
      : rank === 3
        ? Emoji(h, "🥉", "3rd")
        : `#${rank}`

export const formatDate = (ms: number) =>
  new Date(ms).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" })

export const Toggle = <M>(h: Html.H<M>, selected: boolean) =>
  h.button
    .attr("type", "button")
    .attr("role", "radio")
    .attr("aria-checked", selected ? "true" : "false")
    .class("cursor-pointer font-bold", selected ? "bg-pop text-zinc-950" : "bg-white dark:bg-zinc-900")

export const NumberInput = <M>(h: Html.H<M>) =>
  h.input
    .attr("type", "number")
    .attr("inputmode", "numeric")
    .class(
      "brutal-sm min-h-11 w-full min-w-0 bg-white px-3 text-base font-semibold tabular-nums dark:bg-zinc-900",
      "placeholder:font-normal placeholder:text-zinc-500 focus:shadow-[4px_4px_0_0_var(--color-hot)] focus:outline-none"
    )
