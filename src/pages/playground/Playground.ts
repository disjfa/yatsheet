import type { Html } from "effect/ui/html"
import { AppRoute, type Demo } from "../../routes.ts"
import { Counter } from "./demos/Counter.ts"
import { Dice } from "./demos/Dice.ts"
import { Likes } from "./demos/Likes.ts"
import { Stopwatch } from "./demos/Stopwatch.ts"
import { Todos } from "./demos/Todos.ts"

const demos: ReadonlyArray<{ id: Demo; icon: string; title: string; concept: string; file: string }> = [
  {
    id: "counter",
    icon: "🔢",
    title: "Counter",
    concept: "Model, messages, update and view: the loop every component follows.",
    file: "src/pages/playground/demos/Counter.ts"
  },
  {
    id: "todos",
    icon: "✅",
    title: "Todos",
    concept: "Schemas for richer state, keyed lists, derived values and the page title.",
    file: "src/pages/playground/demos/Todos.ts"
  },
  {
    id: "stopwatch",
    icon: "⏱️",
    title: "Stopwatch",
    concept: "Subscriptions: a Stream that runs only while the model says so.",
    file: "src/pages/playground/demos/Stopwatch.ts"
  },
  {
    id: "dice",
    icon: "🎲",
    title: "Dice",
    concept: "Commands: side effects (delay, randomness, failure) run by the runtime.",
    file: "src/pages/playground/demos/Dice.ts"
  },
  {
    id: "likes",
    icon: "❤️",
    title: "Likes",
    concept: "Parent and child: props go down, events come up, keys reset children.",
    file: "src/pages/playground/demos/Likes.ts"
  }
]

// A plain view function, not a component: the playground has no state of its
// own. The chosen demo lives in the URL (`?demo=`), so the sub-menu is just
// links and the back button works.
export const Playground = <M>(h: Html.H<M>, demo: Demo) => {
  const current = demos.find((d) => d.id === demo) ?? demos[0]!
  return h.div.class("grid gap-8 md:grid-cols-[220px_1fr]").children(
    h.nav.class("flex gap-1 overflow-x-auto md:flex-col").attr("aria-label", "Demos").children(
      h.p.class("hidden px-3 pb-2 text-xs font-semibold tracking-widest text-zinc-500 uppercase md:block").children("Concepts"),
      demos.map((d) =>
        h.a
          .key(d.id)
          .attr("href", AppRoute.Playground.href({ search: { demo: d.id } }))
          .attr("aria-current", d.id === demo ? "page" : undefined)
          .class(
            "flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 transition",
            "hover:bg-black/5 dark:hover:bg-white/5 hover:text-zinc-950 dark:hover:text-white",
            "aria-[current=page]:bg-red-600/15 aria-[current=page]:text-red-700 dark:aria-[current=page]:text-red-300"
          )
          .children(h.span.attr("aria-hidden", "true").children(d.icon), d.title)
      )
    ),
    h.section.class("grid content-start gap-6").children(
      h.div.class("grid gap-2").children(
        h.h1.class("text-3xl font-black tracking-tight").children(`${current.icon} ${current.title}`),
        h.p.class("text-lg text-zinc-700 dark:text-zinc-300").children(current.concept),
        h.p.class("text-sm text-zinc-500").children(
          "Edit it in ",
          h.code.class("rounded bg-black/5 dark:bg-white/5 px-1.5 py-0.5 font-mono text-xs text-zinc-700 dark:text-zinc-300").children(current.file)
        )
      ),
      // Each demo is keyed by its id, so switching demos mounts a fresh one.
      // Switching back starts it over: its state lived in the old instance.
      demo === "counter" && Counter(h, { key: "counter" }),
      demo === "todos" && Todos(h, { key: "todos" }),
      demo === "stopwatch" && Stopwatch(h, { key: "stopwatch" }),
      demo === "dice" && Dice(h, { key: "dice" }),
      demo === "likes" && Likes(h, { key: "likes" })
    )
  )
}
