import { defineConfig } from "vite-plus";
import { cloudflare } from "@cloudflare/vite-plugin";
import solid from "@solidjs/vite-plugin";
import { fileRoutes } from "filesystem-routing/vite";
import { seo } from "@rimelight/seo/plugin";
import { security } from "@rimelight/security/plugin";
import { i18n } from "@rimelight/i18n/plugin";
import { ui } from "@rimelight/ui/plugin";
import { precompile } from "@ark/aot/unplugin";

export default defineConfig({
  plugins: [
    // Tests run in Node: the Cloudflare worker runtime would only leave servers hanging.
    ...(process.env["VITEST"] ? [] : [cloudflare()]),

    precompile.vite(),

    solid({
      start: true,
      ssr: true,
      serverFunctions: true,
    }),

    fileRoutes({ types: ".cloudflare/types/file-routes.d.ts" }),

    seo({
      id: "rimelight.com",
      url: "https://rimelight.com",
      name: "Rimelight",
      description: "Welcome to my website!",
      author: "Rimelight",
      branding: {
        logo: { alt: "Rimelight" },
        favicon: { svg: "https://cdn.rimelight.com/logos/logomark_color.svg" },
        appleTouchIcon: "https://cdn.rimelight.com/logos/logomark_color.svg",
        colors: { themeColor: "#ffffff", backgroundColor: "#ffffff" },
      },
      titleTemplate: "%s | Rimelight",
      og: {
        routes: {
          "*/blog/*": "./src/components/og/BlogOgCard.tsx",
          "*/docs/*": "./src/components/og/DocsOgCard.tsx",
        },
      },
    }),

    security({
      domain: "rimelight.com",
      // A picture that was just added to a guide is shown from the browser's memory, and a guide's videos play without cookies.
      imgSrc: ["blob:"],
      frameSrc: ["https://www.youtube-nocookie.com"],
      // While the site is in construction mode, the Space app still gets its web-only block embed (/embed/block), and the
      // game its API and the sign-in it uses. Those routes check who is calling themselves.
      construction: {
        whitelist: [
          "/embed/",
          "/api/v1/",
          "/api/server/v1/",
          "/api/auth/login",
          "/api/auth/refresh",
        ],
      },
      ratelimit: {
        rules: [
          {
            name: "login",
            routes: ["/api/auth/login", "/api/auth/token"],
            methods: ["POST"],
            bindingName: "RATE_LIMIT_LOGIN",
            retryAfter: 60,
          },
          {
            name: "settings-write",
            routes: ["/api/v1/titles/"],
            methods: ["PUT"],
            bindingName: "RATE_LIMIT_SETTINGS",
            retryAfter: 60,
          },
        ],
      },
    }),

    // /embed is outside the [locale] folder (the Space app's web-only block embed), so it is not redirected to a locale prefix.
    i18n({
      types: ".cloudflare/types/i18n.d.ts",
      skipPaths: ["/api", "/_", "/.well-known", "/cdn-cgi", "/embed"],
    }),

    ui({
      logos: {
        logomark: {
          color: "https://cdn.rimelight.com/logos/logomark_color.svg",
          white: "https://cdn.rimelight.com/logos/logomark_white.svg",
          black: "https://cdn.rimelight.com/logos/logomark_black.svg",
        },
        logotype: {
          color: "https://cdn.rimelight.com/logos/logotype_color.svg",
          white: "https://cdn.rimelight.com/logos/logotype_white.svg",
          black: "https://cdn.rimelight.com/logos/logotype_black.svg",
        },
      },
    }),
  ],

  test: {
    environment: "happy-dom",
    include: ["test/**/*.test.{ts,tsx}"],
  },
});
