import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { inspectAttr } from 'kimi-plugin-inspect-react'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  base: '/',
  // The inspector tags every element with code-path="file:line" for the editor.
  // That is only useful while developing, so production HTML stays lean.
  plugins: [...(command === 'serve' ? [inspectAttr()] : []), react()],
  // Google sign-in only returns to addresses listed on the OAuth client, so keep the dev port fixed.
  server: { port: 5173, strictPort: true },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Shared icons otherwise become a burst of ~20 files of a few hundred bytes each.
        // Folding tiny chunks into the chunks that load them saves a round of requests on phones.
        experimentalMinChunkSize: 8_000,
      },
    },
  },
}));
