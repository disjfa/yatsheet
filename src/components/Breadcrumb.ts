import type { Html } from "effect/ui/html"
import { AppRoute } from "../routes.ts"

export type Crumb = { readonly label: string; readonly href: string }

export const Breadcrumb = <M>(h: Html.H<M>, current: string, between: ReadonlyArray<Crumb> = []) => {
  const trail: ReadonlyArray<Crumb> = [{ label: "Games", href: AppRoute.Index.href() }, ...between]
  return h.nav
    .attr("aria-label", "Breadcrumb")
    .class("min-w-0")
    .children(
      h.ol.class("flex min-w-0 items-center gap-2 text-sm text-zinc-500").children(
        trail.flatMap((crumb, i) => [
          h.li
            .key(`crumb-${i}`)
            .class("shrink-0")
            .children(
              h.a
                .class("font-medium hover:text-zinc-950 hover:underline dark:hover:text-white")
                .attr("href", crumb.href)
                .children(crumb.label)
            ),
          h.li.key(`sep-${i}`).attr("aria-hidden", "true").children("›")
        ]),
        h.li
          .key("current")
          .attr("aria-current", "page")
          .class("truncate text-zinc-950 dark:text-white")
          .children(current)
      )
    )
}
