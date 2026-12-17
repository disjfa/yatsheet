import type { Html } from "effect/ui/html"

// The app's styled building blocks. These are view functions, not
// components: no state, they return a builder the caller keeps chaining on,
// e.g. `Button(h, "primary").on("click", ...).children("Save")`.
// `.class(...)` appends, so callers can add their own classes too.

export type ButtonVariant = "primary" | "secondary" | "ghost"

const buttonBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold " +
  "transition select-none cursor-pointer active:scale-95 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 " +
  "disabled:pointer-events-none disabled:opacity-40"

const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-red-600 text-white shadow-lg shadow-red-600/25 dark:shadow-red-900/40 hover:bg-red-500",
  secondary: "bg-black/10 dark:bg-white/10 text-zinc-900 dark:text-zinc-100 ring-1 ring-inset ring-black/10 dark:ring-white/10 hover:bg-black/15 dark:hover:bg-white/15",
  ghost: "text-zinc-600 dark:text-zinc-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-zinc-950 dark:hover:text-white"
}

// A class string, for when a link should look like a button.
export const buttonClass = (variant: ButtonVariant = "secondary") => `${buttonBase} ${buttonVariants[variant]}`

export const Button = <M>(h: Html.H<M>, variant: ButtonVariant = "secondary") =>
  h.button.attr("type", "button").class(buttonClass(variant))

export const TextInput = <M>(h: Html.H<M>) =>
  h.input.class(
    // text-base (16px): smaller text makes iOS zoom in when the field gets focus.
    "w-full min-h-11 rounded-xl bg-white dark:bg-zinc-900 px-4 py-2.5 text-base text-zinc-900 dark:text-zinc-100 ring-1 ring-inset ring-black/10 dark:ring-white/10 " +
      "placeholder:text-zinc-500 transition focus:outline-none focus:ring-2 focus:ring-red-500"
  )

export const Card = <M>(h: Html.H<M>) =>
  h.div.class("rounded-2xl bg-white/60 dark:bg-zinc-900/60 p-6 ring-1 ring-black/10 dark:ring-white/10 shadow-xl shadow-black/10 dark:shadow-black/30")

export const Alert = <M>(h: Html.H<M>) =>
  h.p
    .attr("role", "alert")
    .class("rounded-lg bg-red-500/10 px-4 py-2.5 text-sm text-red-700 dark:text-red-300 ring-1 ring-inset ring-red-500/20")

export const Chip = <M>(h: Html.H<M>) =>
  h.span.class("inline-flex items-center rounded-full bg-black/10 dark:bg-white/10 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:text-zinc-300")

export const medal = (rank: number) => (rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `#${rank}`)

export const formatDate = (ms: number) =>
  new Date(ms).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" })
