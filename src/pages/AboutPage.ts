import type { Html } from "effect/ui/html"
import { Breadcrumb } from "../components/Breadcrumb.ts"
import { Emoji } from "../components/Emoji.ts"
import { buttonClass, Card } from "../components/Ui.ts"

const repo = "https://github.com/disjfa/yatsheet"

// Everything Yatsheet is built with or borrows, with a link and a license.
// Add a line here whenever something new comes in.
const credits = [
  {
    name: "Effect & Effect UI",
    href: "https://ui.effect.website/",
    what: "The framework the app is written in: components, routing and saved state.",
    license: "MIT"
  },
  {
    name: "Tailwind CSS",
    href: "https://tailwindcss.com/",
    what: "The styling.",
    license: "MIT"
  },
  {
    name: "OpenMoji",
    href: "https://openmoji.org/",
    what: "All emoji and icons, from the open-source emoji project.",
    license: "CC BY-SA 4.0"
  },
  {
    name: "Flat UI Colors, French palette",
    href: "https://flatuicolors.com/palette/fr",
    what: "The accent colors: Flat Flesh, Mandarin Red, Dark Sapphire and Livid.",
    license: null
  },
  {
    name: "DJ Airhorn Sound",
    href: "https://freesound.org/",
    what: "The timer's air horn, by freesound_community, from freesound.org.",
    license: null
  },
  {
    name: "Vite & TypeScript",
    href: "https://vite.dev/",
    what: "Building and type-checking the app.",
    license: "MIT"
  },
  {
    name: "GitHub Pages",
    href: "https://pages.github.com/",
    what: "Hosting.",
    license: null
  }
] as const

const external = <M>(h: Html.H<M>, href: string) =>
  h.a.attr("href", href).attr("target", "_blank").attr("rel", "noopener noreferrer")

// A plain view function: the page has no state of its own. Its title is set
// in App's `head`, like the Tools page.
export const AboutPage = <M>(h: Html.H<M>) =>
  h.div.class("mx-auto grid max-w-3xl gap-8").children(
    h.div
      .class("grid gap-2")
      .children(
        Breadcrumb(h, "About"),
        h.h1
          .class("flex items-center gap-3 text-5xl font-light tracking-tight lowercase sm:text-7xl")
          .children(Emoji(h, "🎲"), "About"),
        h.p
          .class("text-zinc-600 dark:text-zinc-400")
          .children(
            "Yatsheet keeps score at game night, so nobody has to do the math. Games are saved in your browser only: nothing is sent anywhere."
          )
      ),

    // ---- Feedback ----------------------------------------------------------
    Card(h)
      .class("grid gap-4")
      .children(
        h.h2.class("text-3xl font-light tracking-tight lowercase").children("Found a bug? Have an idea?"),
        h.p
          .class("text-zinc-600 dark:text-zinc-400")
          .children("Open an issue on GitHub. Ideas for new games and tools are welcome too."),
        h.div
          .class("flex flex-wrap gap-3")
          .children(
            external(h, `${repo}/issues`).class(buttonClass("primary")).children("Report an issue →"),
            external(h, repo).class(buttonClass("secondary")).children("Source code")
          )
      ),

    // ---- Credits -----------------------------------------------------------
    h.section.class("grid gap-4").children(
      h.h2.class("text-4xl font-light tracking-tight lowercase sm:text-5xl").children("Thanks to"),
      h.ul.class("grid gap-3").children(
        credits.map((c) =>
          h.li
            .key(c.name)
            .class("brutal-sm grid gap-1 bg-white px-4 py-3 dark:bg-zinc-900")
            .children(
              h.div
                .class("flex flex-wrap items-baseline justify-between gap-2")
                .children(
                  external(h, c.href)
                    .class(
                      "font-semibold underline decoration-2 underline-offset-2 hover:text-red-600 dark:hover:text-red-400"
                    )
                    .children(c.name),
                  c.license !== null && h.span.class("text-xs font-medium text-zinc-500").children(c.license)
                ),
              h.p.class("text-sm text-zinc-600 dark:text-zinc-400").children(c.what)
            )
        )
      )
    )
  )
