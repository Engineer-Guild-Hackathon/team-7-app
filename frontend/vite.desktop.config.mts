import { fileURLToPath } from "node:url"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: "@/lib/api", replacement: fileURLToPath(new URL("./desktop/api.ts", import.meta.url)) },
      { find: "@", replacement: fileURLToPath(new URL(".", import.meta.url)) },
    ],
  },
  server: { host: "127.0.0.1", port: 1420, strictPort: true },
  build: { outDir: "desktop-dist", target: ["es2022", "safari16", "chrome105"] },
})
