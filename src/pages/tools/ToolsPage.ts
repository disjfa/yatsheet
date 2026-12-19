import type { Html } from "effect/ui/html"
import { tools } from "../../catalog.ts"
import { Emoji } from "../../components/Emoji.ts"
import { Breadcrumb } from "../../components/Breadcrumb.ts"

// A plain view function: the overview has no state of its own.
export const ToolsPage = <M>(h: Html.H<M>) =>
  h.div.class("mx-auto grid max-w-3xl gap-8").children(
    h.div
      .class("grid gap-2")
      .children(
        Breadcrumb(h, "Tools"),
        h.h1.class("text-5xl font-light tracking-tight lowercase sm:text-7xl").children("Tools")
      ),
    h.ul.class("grid gap-3 sm:grid-cols-3").children(
      tools.map((t) =>
        h.li.key(t.title).children(
          h.a
            .class(
              "brutal grid h-full content-start gap-1 bg-white p-4 hover:bg-pop hover:text-zinc-950 dark:bg-zinc-900"
            )
            .attr("href", t.href())
            .children(
              h.span.class("text-4xl").children(Emoji(h, t.icon)),
              h.span.class("text-3xl font-light tracking-tight lowercase").children(t.title),
              h.span.class("text-sm opacity-70").children(t.description)
            )
        )
      )
    )
  )
