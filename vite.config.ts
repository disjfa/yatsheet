import { DevToolsVite } from "@effect/ui-devtools/node"
import tailwindcss from "@tailwindcss/vite"
import { createHash } from "node:crypto"
import { readdirSync, readFileSync } from "node:fs"
import { defineConfig, type Plugin, lazyPlugins } from "vite-plus"

const serviceWorker = (): Plugin => ({
  name: "yatsheet-service-worker",
  apply: "build",
  generateBundle(_, bundle) {
    const files = ["./", ...Object.keys(bundle), ...readdirSync("public").filter((f) => !f.startsWith("."))]
    const version = createHash("sha256")
      .update(files.join("\n"))
      .update(
        Object.values(bundle)
          .map((c) => ("code" in c ? c.code : c.source))
          .join("")
      )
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
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true }
  },
  fmt: {
    semi: false,
    singleQuote: false,
    trailingComma: "none",
    printWidth: 120,
    arrowParens: "always"
  },
  base: "/yatsheet/",
  plugins: lazyPlugins(() => [
    tailwindcss(),
    serviceWorker(),
    DevToolsVite.plugin({ overlay: { position: "BottomRight", exclude: ["Ticked"] } })
  ]),
  server: { host: true }
})
