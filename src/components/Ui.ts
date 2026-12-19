import type { Html } from "effect/ui/html"
import { Emoji } from "./Emoji.ts"

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost"

const buttonVariants: Record<ButtonVariant, string> = {
  primary: "btn btn-primary",
  secondary: "btn btn-secondary",
  danger: "btn btn-danger",
  ghost: "btn btn-ghost"
}

export const buttonClass = (variant: ButtonVariant = "secondary") => buttonVariants[variant]

export const Button = <M>(h: Html.H<M>, variant: ButtonVariant = "secondary") =>
  h.button.attr("type", "button").class(buttonClass(variant))

export const TextInput = <M>(h: Html.H<M>) => h.input.class("field")

export const Card = <M>(h: Html.H<M>) => h.div.class("card")

export const Alert = <M>(h: Html.H<M>) => h.p.attr("role", "alert").class("alert")

export const Chip = <M>(h: Html.H<M>) => h.span.class("chip")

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
    .class("toggle")

export const NumberInput = <M>(h: Html.H<M>) =>
  h.input.attr("type", "number").attr("inputmode", "numeric").class("field-number")
