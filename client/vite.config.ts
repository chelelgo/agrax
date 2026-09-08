// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro (build-only using cloudflare as a default target),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // Still used to render the SPA shell at build time.
    server: { entry: "src/server.ts" },
    // SPA mode: prerender a single HTML shell that the client hydrates and
    // routes from. Every page here sits behind `_authenticated` and loads its
    // data from the API at runtime, so there is nothing to server-render.
    // This is what makes the output deployable as a static site.
    spa: {
      enabled: true,
      // Emit the shell as index.html so a static host serves it as the
      // directory index; the default name is _shell.html.
      prerender: { outputPath: "/index.html" },
    },
  },
  // No server bundle: a static host has nothing to run. Without this, nitro
  // builds for its default Cloudflare Workers target.
  nitro: false,
});