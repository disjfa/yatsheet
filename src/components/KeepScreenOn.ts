import { Effect, Stream } from "effect"
import { Subscription } from "effect/ui"

// CONCEPT: a Subscription that sends no messages, only holds a resource.
//
// While a component lists it in `subscriptions`, the phone's screen stays on
// (the Screen Wake Lock API). When the component unmounts, the Scope closes
// and the lock is released. Browsers drop the lock when the tab is hidden,
// so it's requested again whenever the page becomes visible.
//
// Needs a secure context: localhost or https. On a plain http LAN address
// (your phone hitting the dev server) the API isn't there, and this does nothing.

type Sentinel = { release: () => Promise<void> }
type WakeLockNavigator = Navigator & { wakeLock?: { request: (type: "screen") => Promise<Sentinel> } }

export const keepScreenOn = Subscription.make(
  "keepScreenOn",
  Stream.callback<never>(
    Effect.fnUntraced(function* () {
      const wakeLock = (navigator as WakeLockNavigator).wakeLock
      if (wakeLock === undefined) return

      let sentinel: Sentinel | undefined
      const request = () => {
        if (document.visibilityState !== "visible") return
        wakeLock.request("screen").then(
          (s) => (sentinel = s),
          () => {} // Refused, e.g. battery saver. Not worth bothering anyone about.
        )
      }

      // Each `acquireRelease` pairs a setup with its cleanup in this Scope.
      yield* Effect.acquireRelease(
        Effect.sync(() => {
          request()
          document.addEventListener("visibilitychange", request)
        }),
        () =>
          Effect.sync(() => {
            document.removeEventListener("visibilitychange", request)
            void sentinel?.release()
          })
      )
      // Stay open until the Scope closes.
      yield* Effect.never
    })
  )
)
