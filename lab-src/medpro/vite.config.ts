import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  // Relative URLs: the lab is served from /labs/dbms/medpro/ and loaded into a srcdoc frame with a <base>.
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: /^@\//, replacement: here("./") },
      { find: "server-only", replacement: here("./static/server-only.ts") },
      { find: "node:sqlite", replacement: here("./static/sqlite.ts") },
      { find: "@anthropic-ai/sdk/helpers/beta/zod", replacement: here("./static/anthropic-zod.ts") },
      { find: "@anthropic-ai/sdk", replacement: here("./static/anthropic.ts") },
      { find: "next/dynamic", replacement: here("./static/next-dynamic.tsx") },
    ],
  },
  build: { target: "es2022", outDir: "dist", emptyOutDir: true, chunkSizeWarningLimit: 4000 },
});
