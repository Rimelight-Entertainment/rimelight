import type { PropMeta, ThemeMeta } from "@rimelight/ui/meta";

export function kebabToPascal(name: string): string {
  return name
    .split("-")
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join("");
}

export function filterProps(
  props: PropMeta[],
  options: { hide?: string[]; show?: string[] },
): PropMeta[] {
  if (options.show?.length) {
    return props.filter((p) => options.show!.includes(p.name));
  }
  if (options.hide?.length) {
    return props.filter((p) => !options.hide!.includes(p.name));
  }
  return props;
}

export function generateThemeCode(componentName: string, theme: ThemeMeta): string {
  const slots = Object.entries(theme.base).map(([slot, classes]) => {
    const value = Array.isArray(classes) ? classes.join(" ") : classes;
    return `          ${slot}: ${JSON.stringify(value)}`;
  });

  return `// vite.config.ts
import { defineConfig } from "vite"
import { ui } from "@rimelight/ui/plugin"

export default defineConfig({
  plugins: [
    ui({
      ui: {
        ${componentName}: {
${slots.join(",\n")}
        }
      }
    })
  ]
})`;
}
