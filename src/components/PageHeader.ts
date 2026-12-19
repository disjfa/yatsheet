import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Breadcrumb, type Crumb } from "./Breadcrumb.ts"
import { Emoji, type EmojiChar } from "./Emoji.ts"

export type PageHeaderOptions<M> = {
  readonly title: string
  readonly icon?: EmojiChar
  readonly crumb?: string
  readonly crumbs?: ReadonlyArray<Crumb>
  readonly aside?: View.Input<M>
  readonly ownTitle?: boolean
  readonly above?: View.Input<M>
  readonly intro?: View.Input<M>
  readonly below?: View.Input<M>
}

export const PageHeader = <M>(h: Html.H<M>, options: PageHeaderOptions<M>) => {
  const crumb = Breadcrumb(h, options.crumb ?? options.title, options.crumbs)
  return h.div
    .class("grid gap-2")
    .children(
      options.aside === undefined
        ? crumb
        : h.div.class("flex items-center justify-between gap-3").children(crumb, options.aside),
      options.above,
      h.h1
        .class(
          "text-5xl font-light tracking-tight break-words sm:text-7xl",
          options.icon !== undefined && "flex items-center gap-3",
          options.ownTitle !== true && "lowercase"
        )
        .children(options.icon !== undefined && Emoji(h, options.icon), options.title),
      options.intro !== undefined && h.p.class("text-zinc-600 dark:text-zinc-400").children(options.intro),
      options.below
    )
}
