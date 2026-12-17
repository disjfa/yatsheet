import { Schema } from "effect"
import { Command, Head, Router, UiSchema } from "effect/ui"
import { Html, HtmlHead } from "effect/ui/html"
import { Button, buttonClass } from "./components/Ui.ts"
import { presetOf } from "./domain/Game.ts"
import { Store } from "./games/GameStore.ts"
import { ResultPage } from "./pages/games/ResultPage.ts"
import { Home } from "./pages/Home.ts"
import { NewGame } from "./pages/NewGame.ts"
import { PlayPage } from "./pages/play/PlayPage.ts"
import { Playground } from "./pages/playground/Playground.ts"
import { AppRoute } from "./routes.ts"

const AppNavigation = Router.navigable(AppRoute)

export const AppMessage = UiSchema.TaggedEnum({
  ChangedRoute: { route: AppRoute },
  ClickedHome: {}
})

const menuLink = "rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-600 dark:text-zinc-400 transition hover:bg-black/5 dark:hover:bg-white/5 hover:text-zinc-950 dark:hover:text-white " +
  "aria-[current=page]:bg-black/10 dark:aria-[current=page]:bg-white/10 aria-[current=page]:text-zinc-950 dark:aria-[current=page]:text-white"

export const App = Html.component({
  name: "App",
  props: Schema.Struct({ route: AppRoute }),
  model: Schema.Struct({ route: AppRoute }),
  message: AppMessage,
  // The header shows "Current game" only while a game is in progress.
  reads: { state: Store }
}).make({
  init: ($) => ({ route: $.props.route }),
  update: {
    ChangedRoute: ($, { route }) => $.evolve({ route }),
    ClickedHome: ($) => $.run(AppNavigation.Index.push().pipe(Command.asNoop))
  },
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model.route, (route) => AppMessage.ChangedRoute({ route }))
  ],
  head: ({ model }) => [
    Head.titleTemplate((title) => `${title} · Yatsheet`),
    HtmlHead.lang("en"),
    // The playground is a view function, not a component, so its title is
    // set here. A demo that sets its own title (Todos) comes later and wins.
    ...(model.route._tag === "Playground" ? [Head.title("Playground")] : [])
  ],
  view: (h, { route }) => {
    const current = h.reads.state.current
    const tabs = [
      { label: "Games", icon: "🏠", href: AppRoute.Index.href(), active: route._tag === "Index" || route._tag === "Result" },
      // Only useful while a game is going.
      ...(current !== null
        ? [{ label: "Game", icon: "▶", href: AppRoute.Play.href(), active: route._tag === "Play" }]
        : []),
      { label: "New", icon: "＋", href: AppRoute.NewGame.href(), active: route._tag === "NewGame" },
      { label: "Learn", icon: "🧪", href: AppRoute.Playground.href(), active: route._tag === "Playground" }
    ]
    return h.div.class("min-h-dvh").children(
      // ---- Top bar: logo everywhere, menu only on wider screens ----------------
      h.header
        .class("sticky top-0 z-20 border-b border-black/10 dark:border-white/10 bg-zinc-50/85 dark:bg-zinc-950/85 pt-[env(safe-area-inset-top)] backdrop-blur-lg")
        .children(
          h.div.class("mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:h-16").children(
            h.a
              .class("flex items-center gap-2 text-lg font-black tracking-tight")
              .attr("href", AppRoute.Index.href())
              .children(
                h.img.attr("src", `${import.meta.env.BASE_URL}icon.svg`).attr("alt", "").class("size-8 rounded-lg shadow-lg shadow-red-600/25 dark:shadow-red-900/50"),
                "Yatsheet"
              ),
            h.nav.class("mr-auto hidden gap-1 sm:flex").attr("aria-label", "Main").children(
              tabs.filter((t) => t.label !== "New").map((tab) =>
                h.a
                  .key(tab.label)
                  .attr("href", tab.href)
                  .attr("aria-current", tab.active ? "page" : undefined)
                  .class(menuLink)
                  .children(tab.label === "Game" ? "▶ Current game" : tab.label === "Learn" ? "Playground" : tab.label)
              )
            ),
            // On phones "New" lives in the tab bar. The wrapper hides it: `hidden`
            // on the button itself would fight with the button's `inline-flex`.
            route._tag !== "NewGame" &&
              h.div.class("ml-auto hidden sm:block").children(
                h.a.class(buttonClass("primary")).attr("href", AppRoute.NewGame.href()).children("+ New game")
              )
          )
        ),
      // Extra bottom padding on phones so the tab bar never covers content.
      h.main.class("mx-auto max-w-6xl px-4 pt-6 pb-32 sm:py-8").children(
        AppRoute.match(route, {
          Index: (route) => Home(h, { key: AppRoute.printPath(route) }),
          NewGame: (route) => {
            // A rematch starts from an earlier game: same type, name and players.
            const { from: fromId, preset } = route.search
            const from = fromId === undefined
              ? undefined
              : [current, ...h.reads.state.history].find((g) => g?.id === fromId) ?? undefined
            return NewGame(h, {
              // Keyed on both, so another preset or rematch starts a fresh form.
              key: `new:${preset}:${fromId ?? ""}`,
              props: from === undefined
                ? { preset, title: "", playerNames: [], rematch: false }
                : { preset: presetOf(from).id, title: from.title, playerNames: from.players.map((p) => p.name), rematch: true }
            })
          },
          Play: (route) => PlayPage(h, { key: AppRoute.printPath(route) }),
          Result: (route) => ResultPage(h, { key: AppRoute.printPath(route), props: { id: route.params.id } }),
          Playground: (route) => Playground(h, route.search.demo),
          NotFound: () =>
            h.section.class("grid place-items-center gap-4 py-24 text-center").children(
              h.p.class("text-7xl font-black text-red-600").children("404"),
              h.h1.class("text-2xl font-bold").children("Page not found"),
              Button(h, "secondary").on("click", AppMessage.ClickedHome()).children("Go home")
            )
        })
      ),
      // ---- Bottom tab bar: phones only, within thumb reach ---------------------
      h.nav
        .attr("aria-label", "Main")
        .class(
          "fixed inset-x-0 bottom-0 z-20 border-t border-black/10 dark:border-white/10 bg-zinc-50/90 dark:bg-zinc-950/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg sm:hidden"
        )
        .children(
          h.div.class("mx-auto flex max-w-md").children(
            tabs.map((tab) =>
              h.a
                .key(tab.label)
                .attr("href", tab.href)
                .attr("aria-current", tab.active ? "page" : undefined)
                .class(
                  "flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium text-zinc-500 transition",
                  "aria-[current=page]:text-red-600 dark:aria-[current=page]:text-red-400"
                )
                .children(
                  h.span
                    .class(
                      "grid h-7 w-12 place-items-center rounded-full text-lg leading-none",
                      tab.active && "bg-red-600/15"
                    )
                    .children(tab.icon),
                  tab.label
                )
            )
          )
        )
    )
  }
})
