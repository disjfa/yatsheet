import { Effect, Stream } from "effect"
import { Subscription } from "effect/ui"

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
          () => {}
        )
      }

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
      yield* Effect.never
    })
  )
)
