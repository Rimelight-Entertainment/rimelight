import { generateHydrationScript, renderToString } from "@solidjs/web";
import { setCurrentLocale } from "@rimelight/i18n";
import App from "./app.tsx";
import { ENTRIES, stateFromUrl } from "./model.ts";
import type { RenderedPage } from "../scripts/shell.ts";

/** Renders one request path to the shell's head and body. Used by the dev server and by prerender. */
export function render(input: string): RenderedPage {
  const url = new URL(input, "http://localhost");
  const initial = stateFromUrl(url);
  // Built-in strings read the locale while components render, so it is set before the render starts.
  setCurrentLocale(initial.locale);
  const html = renderToString(() => <App path={url.pathname} initial={initial} />);
  return { head: generateHydrationScript(), html };
}

/** Every page the static build writes: the home page, the parity view, and each entry's variants. */
export function pageUrls(): string[] {
  return [
    "/",
    "/parity",
    ...ENTRIES.flatMap((entry) =>
      entry.variants.map((variant) => `/stories/${entry.id}/${variant.id}/`),
    ),
  ];
}
