import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";

// Plugin order matters: TanStack Start must see the router before React, and
// Nitro only runs for production builds (it emits the deployable server).
// Never set `ssr.external`/`resolve.external` — the server bundle has no runtime
// module resolution.
export default defineConfig(({ command }) => ({
  plugins: [
    tanstackStart({
      // Use src/server.ts as the SSR entry (our error wrapper).
      server: { entry: "server" },
    }),
    viteReact(),
    tailwindcss(),
    ...(command === "build" ? [nitro()] : []),
  ],
  resolve: {
    // Replaces vite-tsconfig-paths: resolve "@/..." from tsconfig.json.
    tsconfigPaths: true,
  },
  server: {
    host: true,
    port: 8080,
  },
  preview: {
    host: true,
    port: 8080,
  },
}));
