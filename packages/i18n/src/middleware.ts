import { AsyncLocalStorage } from "node:async_hooks";
import type { MiddlewareHandler } from "hono";
import {
  activeConfig,
  isSkippedPath,
  loadLocale,
  loadPathname,
  matchLanguage,
  matchLocale,
  registerLocaleResolver,
} from "./runtime";

/** The first configured locale that an `Accept-Language` header asks for, matching the full tag first. */
const fromAcceptLanguage = (header = ""): string | undefined => {
  for (const entry of header.split(",")) {
    const tag = entry.split(";")[0]!.trim();
    const match = matchLanguage(tag);
    if (match) return match;
  }
  return undefined;
};

/**
 * Hono i18n middleware for locale resolution, route redirection,
 * and serving `/locales/:locale.json` for external consumers (e.g. game clients).
 * Calling it registers the per-request locale with `getCurrentLocale()`.
 */
export const i18n = (): MiddlewareHandler => {
  const storage = new AsyncLocalStorage<string>();
  registerLocaleResolver(() => storage.getStore());

  return async (c, next) => {
    const { pathname, search } = new URL(c.req.url);

    // Serve static JSON translations over HTTP for external consumers (e.g. game clients)
    if (pathname.startsWith("/locales/") && pathname.endsWith(".json")) {
      const locale = pathname.slice(9, -5);
      const known = Object.hasOwn(activeConfig.translations, locale);
      if (known) await loadLocale(locale);
      const translations = known ? activeConfig.translations[locale] : undefined;
      return translations
        ? c.json(translations, 200, {
            "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
          })
        : c.notFound();
    }

    const prefix = matchLocale(pathname.split("/")[1]);
    const locale =
      prefix ?? fromAcceptLanguage(c.req.header("accept-language")) ?? activeConfig.defaultLocale;

    const target =
      /^(GET|HEAD)$/i.test(c.req.method) &&
      !isSkippedPath(pathname) &&
      (activeConfig.prefixDefaultLocale
        ? !prefix && `/${locale}${pathname}`
        : prefix === activeConfig.defaultLocale && (pathname.slice(prefix.length + 1) || "/"));

    if (target) return c.redirect(`${target}${search}`, 302);

    // Render with this URL's translations loaded. The page's client gets them as a serialized payload.
    return storage.run(locale, async () => {
      // A skipped path has no page, but its handler still answers in this locale, as the API's messages do.
      await (isSkippedPath(pathname) ? loadLocale(locale) : loadPathname(pathname));
      await next();
    });
  };
};
