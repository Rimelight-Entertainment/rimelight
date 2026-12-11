import "virtual:uno.css";
import "./gallery.css";
import { hydrate, render } from "@solidjs/web";
import { setCurrentLocale } from "@rimelight/i18n";
import App from "./app.tsx";
import { stateFromUrl } from "./model.ts";

const url = new URL(window.location.href);
const initial = stateFromUrl(url);
// Same locale as the server render, so the hydrated markup matches.
setCurrentLocale(initial.locale);

const root = document.getElementById("app");
if (!root) throw new Error("gallery: #app is missing from index.html");

const props = { path: url.pathname, initial };

if (url.searchParams.get("ssr") === "off") {
  // Client-only: the server sent the empty shell, so render from scratch.
  root.replaceChildren();
  render(() => <App {...props} />, root);
} else {
  hydrate(() => <App {...props} />, root);
}
