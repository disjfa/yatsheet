import { Effect, Layer } from "effect"
import { AtomRegistry } from "effect/reactivity"
import { Router } from "effect/ui"
import { BrowserHost, BrowserRouter } from "effect/ui/html"
import { App } from "./App.ts"
import { AppRoute } from "./routes.ts"
import { unlockAudio } from "./platform/Sound.ts"

const Main = Layer.suspend(() => BrowserHost.mount(App, Router.props(AppRoute), document.getElementById("app")!)).pipe(
  Layer.provide([BrowserRouter.layer({ routes: AppRoute, base: import.meta.env.BASE_URL }), AtomRegistry.layer])
)

unlockAudio()

Layer.launch(Main).pipe(Effect.runFork)

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).then(
    (registration) => {
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") registration.update().catch(() => {})
      })
    },
    () => {}
  )
}
