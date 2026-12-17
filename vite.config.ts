import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "vite"

export default defineConfig({
  // Served from https://disjfa.github.io/yatsheet/. In code, use
  // `import.meta.env.BASE_URL` instead of hard-coding this path.
  base: "/yatsheet/",
  plugins: [tailwindcss()],
  // Listen on your network too, so you can open the dev server on your phone
  // (Vite prints the "Network:" URL when it starts).
  server: { host: true }
})
