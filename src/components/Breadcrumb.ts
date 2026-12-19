import type { Html } from "effect/ui/html"
import { AppRoute } from "../routes.ts"

export type Crumb = { readonly label: string; readonly href: string }

// The trail above a page's title: Games (the home page, named like its tab),
// any pages in between, then the page itself (not a link). A plain view
// function, like ToolsPage: it has no state, so it doesn't need to be a
// component.
//
//   Breadcrumb(h, "Dice")                                   Games › Dice
//   Breadcrumb(h, "Dice", [{ label: "Tools", href: … }])    Games › Tools › Dice
export const Breadcrumb = <M>(h: Html.H<M>, current: string, between: ReadonlyArray<Crumb> = []) => {
  // Links are printed while rendering: only then does the router know the
  // `/yatsheet/` base path.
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
        // A long game name is cut off rather than wrapping the trail.
        h.li
          .key("current")
          .attr("aria-current", "page")
          .class("truncate text-zinc-950 dark:text-white")
          .children(current)
      )
    )
}
