import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite-plus";
import solid from "@solidjs/vite-plugin";
import { ui } from "@rimelight/ui/plugin";
import { i18n } from "@rimelight/i18n/plugin";
import { fillShell, type RenderedPage } from "./scripts/shell.ts";

// The gallery's own strings are none: ui's built-in strings come from @rimelight/ui, so the
// i18n plugin only needs the locale codes (the same two the story toolbar offers).
const LOCALES = ["en", "pt"];

interface EntryServer {
  render: (url: string) => RenderedPage;
}

/**
 * Dev SSR, as rimelight.com does: each HTML request is rendered on the server
 * (src/entry-server.tsx) and hydrated in the browser, so hydration warnings show
 * in the console while working. `?ssr=off` serves the empty shell for client-only rendering.
 */
function devSsr(): Plugin {
  return {
    name: "gallery:dev-ssr",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? "/";
        const pathname = url.split("?")[0] ?? "/";
        const wantsHtml = (req.headers.accept ?? "").includes("text/html");
        if (req.method !== "GET" || !wantsHtml || /\.[a-z0-9]+$/i.test(pathname)) return next();
        try {
          const template = await server.transformIndexHtml(
            url,
            await readFile(resolve(server.config.root, "index.html"), "utf8"),
          );
          const clientOnly = new URL(url, "http://localhost").searchParams.get("ssr") === "off";
          const entry = (await server.ssrLoadModule("/src/entry-server.tsx")) as EntryServer;
          const page: RenderedPage = clientOnly ? { head: "", html: "" } : entry.render(url);
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(fillShell(template, page));
        } catch (error) {
          server.ssrFixStacktrace(error as Error);
          next(error);
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [
    solid({ ssr: true }),
    // The stories are data (docs.json), not source: UnoCSS scans it so a story's `class` (w-40) gets its CSS.
    ui({ unocss: { content: { pipeline: { include: [/[\\/]docs\.json($|\?)/] } } } }),
    i18n({
      locales: LOCALES,
      defaultLocale: "en",
      translations: Object.fromEntries(LOCALES.map((locale) => [locale, {}])),
      types: false,
    }),
    devSsr(),
  ],
});
