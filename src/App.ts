import { Schema } from "effect"
import { Command, Head, Router, UiSchema } from "effect/ui"
import { Html, HtmlHead } from "effect/ui/html"
import { Button } from "./components/Ui.ts"
import { gameTypeOfGame } from "./games/Game.ts"
import { gameTypeById } from "./games/registry.ts"
import { Store } from "./state/GameStore.ts"
import { AboutPage } from "./pages/AboutPage.ts"
import { RulesPage } from "./pages/RulesPage.ts"
import { HistoryPage } from "./pages/games/HistoryPage.ts"
import { ResultPage } from "./pages/games/ResultPage.ts"
import { Home } from "./pages/Home.ts"
import { NewGame } from "./pages/NewGame.ts"
import { PlayPage } from "./pages/play/PlayPage.ts"
import { DicePage } from "./pages/tools/DicePage.ts"
import { ListPage } from "./pages/tools/ListPage.ts"
import { TimerPage } from "./pages/tools/TimerPage.ts"
import { ToolsPage } from "./pages/tools/ToolsPage.ts"
import { AppRoute } from "./routes.ts"
import { Emoji, type EmojiChar } from "./components/Emoji.ts"
import { Breadcrumb } from "./components/Breadcrumb.ts"

const AppNavigation = Router.navigable(AppRoute)

export const AppMessage = UiSchema.TaggedEnum({
  ChangedRoute: { route: AppRoute },
  ClickedHome: {}
})

const menuLink =
  "rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-600 dark:text-zinc-400 transition hover:bg-black/5 dark:hover:bg-white/5 hover:text-zinc-950 dark:hover:text-white " +
  "aria-[current=page]:bg-black/10 dark:aria-[current=page]:bg-white/10 aria-[current=page]:text-zinc-950 dark:aria-[current=page]:text-white " +
  // A tab without a link yet (Current game, before a game starts).
  "aria-disabled:pointer-events-none aria-disabled:opacity-40"

export const App = Html.component({
  name: "App",
  props: Schema.Struct({ route: AppRoute }),
  model: Schema.Struct({ route: AppRoute }),
  message: AppMessage,
  // The menu's Current game tab is enabled only while a game is in progress.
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
    // The tools overview, About and Rules are view functions, not
    // components, so their titles are set here.
    ...(model.route._tag === "Tools" ? [Head.title("Tools")] : []),
    ...(model.route._tag === "About" ? [Head.title("About")] : []),
    ...(model.route._tag === "Rules" ? [Head.title(`${gameTypeById(model.route.params.game).title} rules`)] : [])
  ],
  view: (h, { route }) => {
    const current = h.reads.state.current
    const tabs = [
      // New game and the tools are opened from the cards on Home, so they
      // count as Games.
      {
        label: "Games",
        icon: "🏠" as EmojiChar,
        href: AppRoute.Index.href(),
        active: !["Play", "History", "Result", "About", "NotFound"].includes(route._tag),
        disabled: false
      },
      // Credits, and where to report a bug.
      {
        label: "About",
        icon: "ℹ️" as EmojiChar,
        href: AppRoute.About.href(),
        active: route._tag === "About",
        disabled: false
      },
      // Every finished game; a game's results count as part of it.
      {
        label: "Past games",
        icon: "🏆" as EmojiChar,
        href: AppRoute.History.href(),
        active: route._tag === "History" || route._tag === "Result",
        disabled: false
      },
      // Always there, so the menu doesn't move, but disabled until a game starts.
      // Its icon is the game being played (🗒️ or 🎲), or ▶ before one starts.
      {
        label: "Game",
        icon: current === null ? "▶" : gameTypeOfGame(current).icon,
        href: AppRoute.Play.href(),
        active: route._tag === "Play",
        disabled: current === null
      }
    ]
    return h.div.class("min-h-dvh").children(
      // ---- Top bar: logo everywhere, menu only on wider screens ----------------
      h.header
        .class(
          "sticky top-0 z-20 border-b-2 border-[var(--ink)] bg-zinc-50/85 dark:bg-zinc-950/85 pt-[env(safe-area-inset-top)] backdrop-blur-lg"
        )
        .children(
          h.div.class("mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:h-16").children(
            h.a
              .class("flex items-center gap-2 text-3xl font-light tracking-tight lowercase")
              .attr("href", AppRoute.Index.href())
              .children(
                h.img
                  .attr("src", `${import.meta.env.BASE_URL}icon.svg`)
                  .attr("alt", "")
                  .class("size-8"),
                "Yatsheet"
              ),
            h.nav
              .class("hidden gap-1 sm:flex")
              .attr("aria-label", "Main")
              .children(
                tabs.map((tab) =>
                  h.a
                    .key(tab.label)
                    .attr("href", tab.disabled ? undefined : tab.href)
                    .attr("aria-current", tab.active ? "page" : undefined)
                    .attr("aria-disabled", tab.disabled ? "true" : undefined)
                    .class(menuLink)
                    .children(...(tab.label === "Game" ? [Emoji(h, tab.icon), " Current game"] : [tab.label]))
                )
              )
          )
        ),
      // Extra bottom padding on phones so the tab bar never covers content.
      h.main.class("mx-auto max-w-6xl px-4 pt-6 pb-32 sm:py-8").children(
        AppRoute.match(route, {
          Index: (route) => Home(h, { key: AppRoute.printPath(route) }),
          NewGame: (route) => {
            // A rematch starts from an earlier game: same type, name and players.
            const { from: fromId, game } = route.search
            const from =
              fromId === undefined
                ? undefined
                : ([current, ...h.reads.state.history].find((g) => g?.id === fromId) ?? undefined)
            return NewGame(h, {
              // Keyed on both, so another game type or rematch starts a fresh form.
              key: `new:${game}:${fromId ?? ""}`,
              props:
                from === undefined
                  ? { game, title: "", playerNames: [], rematch: false }
                  : {
                      game: from.sheet._tag,
                      title: from.title,
                      playerNames: from.players.map((p) => p.name),
                      rematch: true
                    }
            })
          },
          Play: (route) => PlayPage(h, { key: AppRoute.printPath(route) }),
          History: (route) => HistoryPage(h, { key: AppRoute.printPath(route) }),
          Result: (route) => ResultPage(h, { key: AppRoute.printPath(route), props: { id: route.params.id } }),
          Tools: () => ToolsPage(h),
          About: () => AboutPage(h),
          Rules: (route) => RulesPage(h, route.params.game),
          Dice: () => DicePage(h, { key: "dice" }),
          List: () => ListPage(h, { key: "list" }),
          Timer: () => TimerPage(h, { key: "timer" }),
          NotFound: () =>
            h.div
              .class("grid gap-6")
              .children(
                Breadcrumb(h, "Not found"),
                h.section
                  .class("grid place-items-center gap-4 py-24 text-center")
                  .children(
                    h.p.class("text-9xl font-thin text-red-600").children("404"),
                    h.h1.class("text-4xl font-light tracking-tight sm:text-5xl lowercase").children("Page not found"),
                    Button(h, "secondary").on("click", AppMessage.ClickedHome()).children("Go home")
                  )
              )
        })
      ),
      // ---- Bottom tab bar: phones only, within thumb reach ---------------------
      h.nav
        .attr("aria-label", "Main")
        .class(
          "fixed inset-x-0 bottom-0 z-20 border-t-2 border-[var(--ink)] bg-zinc-50/90 dark:bg-zinc-950/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg sm:hidden"
        )
        .children(
          h.div.class("mx-auto flex max-w-md").children(
            tabs.map((tab) =>
              h.a
                .key(tab.label)
                .attr("href", tab.disabled ? undefined : tab.href)
                .attr("aria-current", tab.active ? "page" : undefined)
                .attr("aria-disabled", tab.disabled ? "true" : undefined)
                .class(
                  "flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium text-zinc-500 transition",
                  "aria-[current=page]:text-red-600 dark:aria-[current=page]:text-red-400",
                  "aria-disabled:pointer-events-none aria-disabled:opacity-40"
                )
                .children(
                  h.span
                    .class(
                      "grid h-7 w-12 place-items-center rounded-[4px] border-2 border-transparent text-lg leading-none",
                      tab.active && "brutal-sm bg-pop"
                    )
                    .children(Emoji(h, tab.icon)),
                  tab.label
                )
            )
          )
        )
    )
  }
})
