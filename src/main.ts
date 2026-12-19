import { Effect, Layer } from "effect"
import { AtomRegistry } from "effect/reactivity"
import { Router } from "effect/ui"
import { BrowserHost, BrowserRouter } from "effect/ui/html"
import { App } from "./App.ts"
import { AppRoute } from "./routes.ts"
import { unlockAudio } from "./tools/Sound.ts"

// The entry module provides only platform Layers: the router, and the
// AtomRegistry that holds the saved game state (see state/GameStore.ts).
const Main = Layer.suspend(() => BrowserHost.mount(App, Router.props(AppRoute), document.getElementById("app")!)).pipe(
  Layer.provide([
    // The app lives under a subfolder (see `base` in vite.config.ts). Links
    // printed from the routes get the same prefix.
    BrowserRouter.layer({ routes: AppRoute, base: import.meta.env.BASE_URL }),
    AtomRegistry.layer
  ])
)

// Sounds (the timer) need a tap before they may play; see tools/Sound.ts.
unlockAudio()

Layer.launch(Main).pipe(Effect.runFork)

// Offline support, for the built app only (the dev server changes too often
// to cache). The worker is written by the build; see src/sw.js.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).then(
    (registration) => {
      // An installed app on a phone is often resumed, not reloaded. Look for a
      // new version each time it comes back to the front, so the next reload
      // or launch has it.
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") registration.update().catch(() => {})
      })
    },
    () => {}
  )
}
