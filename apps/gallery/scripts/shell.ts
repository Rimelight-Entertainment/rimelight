/** Fills the index.html shell with a server render. Used by vite.config.ts (dev) and prerender.ts (build). */
export interface RenderedPage {
  head: string;
  html: string;
}

export function fillShell(template: string, page: RenderedPage): string {
  // Function replacers: the markup may contain "$&"-style sequences that a string replacement would expand.
  return template
    .replace("%APP_HEAD%", () => page.head)
    .replace("%APP_HTML%", () => page.html);
}
