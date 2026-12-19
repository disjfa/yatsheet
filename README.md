# Yatsheet

Keep score at game night. No math needed. Add players, enter points per round
(or fill in a Yahtzee scorecard), and the totals add themselves up. Games are
saved in your browser, so a reload never loses the score.

Live: https://disjfa.github.io/yatsheet/

Built with [Effect UI](https://ui.effect.website/) and Tailwind CSS.

Emoji by [OpenMoji](https://openmoji.org/), the open-source emoji and icon
project, under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
The SVGs used are copied into `src/emoji/`; see `src/components/Emoji.ts`.

## Develop

```sh
vp install
vp run dev        # http://localhost:5173/yatsheet/
vp run typecheck
vp run test       # unit tests (Vitest)
vp check          # format, lint and type-check in one go
vp check --fix    # ...and fix what it can
vp run build      # output in dist/
```

## Deploy

```sh
vp run deploy     # builds, then pushes dist/ to the gh-pages branch
```

GitHub Pages serves the `gh-pages` branch (Settings → Pages → Deploy from a
branch → `gh-pages` / root). `404.html` is a copy of `index.html`, so reloading
a deep link like `/yatsheet/play` still opens the app.
