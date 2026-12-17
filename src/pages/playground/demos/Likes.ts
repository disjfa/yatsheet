import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Button, Card } from "../../../components/Ui.ts"

// CONCEPT: Parent and child components — props go down, events go up.
//
// `LikeButton` owns its own count. The parent passes it a `label` (props)
// and hears about clicks through `onEmit` (events). A parent can't reach
// into a child's model. To reset the children it changes their `key`, which
// mounts fresh instances.
//
// Try: add a `max` prop to LikeButton that disables it at the limit.

// ---- Child ---------------------------------------------------------------

const LikeButtonMessage = UiSchema.TaggedEnum({ ClickedLike: {} })

// Events are what a child tells its parent.
const LikeButtonEvents = UiSchema.TaggedEnum({ Liked: { label: Schema.String } })

const LikeButton = Html.component({
  name: "LikeButton",
  props: Schema.Struct({ label: Schema.String, emoji: Schema.String }),
  model: Schema.Struct({ count: Schema.Number }),
  message: LikeButtonMessage,
  events: LikeButtonEvents
}).make({
  init: () => ({ count: 0 }),
  update: {
    // Update its own model AND tell the parent.
    ClickedLike: ($) =>
      $.evolve({ count: (n) => n + 1 }).emit(LikeButtonEvents.Liked({ label: $.props.label }))
  },
  view: (h, model) =>
    h.button
      .attr("type", "button")
      .class(
        "group grid w-32 cursor-pointer justify-items-center gap-2 rounded-2xl p-5 ring-1 transition select-none active:scale-95",
        model.count > 0
          ? "bg-red-600/10 ring-red-500/40 hover:bg-red-600/20"
          : "bg-black/5 dark:bg-white/5 ring-black/10 dark:ring-white/10 hover:bg-black/10 dark:hover:bg-white/10"
      )
      .on("click", LikeButtonMessage.ClickedLike())
      .children(
        h.span.class("text-4xl transition group-hover:scale-110").children(h.props.emoji),
        h.span.class("text-sm font-semibold").children(h.props.label),
        h.span
          .class("text-sm tabular-nums", model.count > 0 ? "text-red-600 dark:text-red-400" : "text-zinc-500")
          .children(`${model.count > 0 ? "❤️" : "🤍"} ${model.count}`)
      )
})

// ---- Parent --------------------------------------------------------------

const LikesMessage = UiSchema.TaggedEnum({
  LikedChild: { label: Schema.String },
  ClickedResetAll: {}
})

const things = [
  { label: "Cats", emoji: "🐈‍⬛" },
  { label: "Metal", emoji: "🤘" },
  { label: "Effect", emoji: "⚡" }
]

export const Likes = Html.component({
  name: "Likes",
  model: Schema.Struct({
    total: Schema.Number,
    last: Schema.NullOr(Schema.String),
    generation: Schema.Number
  }),
  message: LikesMessage
}).make({
  init: () => ({ total: 0, last: null, generation: 0 }),
  update: {
    LikedChild: ($, { label }) => $.evolve({ total: (n) => n + 1, last: label }),
    // Bumping `generation` changes every child's key → fresh children.
    ClickedResetAll: ($) => $.evolve({ total: 0, last: null, generation: (n) => n + 1 })
  },
  view: (h, model) =>
    Card(h).class("grid justify-items-center gap-6 py-10").children(
      h.div.class("flex flex-wrap justify-center gap-3").children(
        things.map(({ label, emoji }) =>
          LikeButton(h, {
            key: `${label}:${model.generation}`,
            props: { label, emoji },
            onEmit: { Liked: ({ label }) => LikesMessage.LikedChild({ label }) }
          })
        )
      ),
      h.p.class("text-zinc-600 dark:text-zinc-400").children(
        "Parent knows: ",
        h.strong.class("text-zinc-950 dark:text-white tabular-nums").children(`${model.total} likes`),
        model.last && ` · last one for ${model.last}`
      ),
      Button(h, "ghost").on("click", LikesMessage.ClickedResetAll()).disabled(model.total === 0).children("Reset all")
    )
})
