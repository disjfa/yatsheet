import tailwindcss from "@tailwindcss/vite"
import { createHash } from "node:crypto"
import { readdirSync, readFileSync } from "node:fs"
import { defineConfig, type Plugin } from "vite"

// Writes `sw.js` (the service worker, see src/sw.js) into the build, with the
// list of files to keep offline: everything Vite built plus everything in
// public/. The cache name hashes that list, so each deploy with changes
// gets a new worker, which swaps in the new files.
const serviceWorker = (): Plugin => ({
  name: "yatsheet-service-worker",
  apply: "build",
  generateBundle(_, bundle) {
    const files = [
      "./",
      ...Object.keys(bundle),
      ...readdirSync("public").filter((f) => !f.startsWith("."))
    ]
    const version = createHash("sha256")
      .update(files.join("\n"))
      .update(Object.values(bundle).map((c) => ("code" in c ? c.code : c.source)).join(""))
      .digest("hex")
      .slice(0, 12)
    this.emitFile({
      type: "asset",
      fileName: "sw.js",
      source: readFileSync("src/sw.js", "utf8")
        .replace("__VERSION__", version)
        .replace("__FILES__", JSON.stringify(files))
    })
  }
})

export default defineConfig({
  // Served from https://disjfa.github.io/yatsheet/. In code, use
  // `import.meta.env.BASE_URL` instead of hard-coding this path.
  base: "/yatsheet/",
  plugins: [tailwindcss(), serviceWorker()],
  // Listen on your network too, so you can open the dev server on your phone
  // (Vite prints the "Network:" URL when it starts).
  server: { host: true }
})
