import { presetIcons, presetTypography, presetWind4, type Preset } from "unocss";
import designTokens from "@rimelight/design/tokens.json" with { type: "json" };
import type { ColorModeInput, UIConfig } from "./types";
import { DEFAULT_ICONS, toIconClass } from "./constants/icons";
import { resolveWebFontsPreset } from "./fonts";
import { PALETTES } from "./constants/palettes";
import { UI_STATES, type UiStateDef } from "./utilities.generated";

export { PALETTES };

type DesignPair = { light: string; dark: string };
type DesignToken = { $type: string; $value: any };

// Resolved values from @rimelight/design (generated/tokens.json). Built-in palettes and
// role variables come from here; nothing in this file recomputes them.
const DESIGN = designTokens as unknown as Record<string, DesignToken>;

const lc = (hex: string) => hex.toLowerCase();

// `ramp.<palette>.<shade>` -> per-shade light/dark pair.
const DESIGN_RAMPS: Record<string, Record<string, DesignPair>> = {};
for (const [path, token] of Object.entries(DESIGN)) {
  const m = /^ramp\.([a-z]+)\.(\d+)$/.exec(path);
  if (m) (DESIGN_RAMPS[m[1]!] ??= {})[m[2]!] = token.$value as DesignPair;
}

const fontList = (v: string | string[]): string =>
  (Array.isArray(v) ? v : [v]).map((f) => (/\s/.test(f) ? JSON.stringify(f) : f)).join(", ");

// A layered shadow token (`shadow.sm`): each layer is `[inset] x y blur spread colour`, colours already resolved.
function shadowLayers(layers: any[]): string {
  return layers
    .map(
      (l) =>
        `${l.inset ? "inset " : ""}${l.offsetX} ${l.offsetY} ${l.blur} ${l.spread} ${lc(l.color.light)}`,
    )
    .join(", ");
}

// The keys of one token group (`space.4` -> `4`) with their resolved values.
function tokenScale(group: string): Record<string, any> {
  const out: Record<string, any> = {};
  for (const [path, token] of Object.entries(DESIGN)) {
    if (path.startsWith(`${group}.`)) out[path.slice(group.length + 1)] = token.$value;
  }
  return out;
}

// UnoCSS names the bare utility DEFAULT; the token group calls it `default`.
const withDefault = ({ default: d, ...rest }: Record<string, any>): Record<string, any> => ({
  DEFAULT: d,
  ...rest,
});

// Role variables (`--rl-color-*`, `--rl-size-*`, `--rl-radius-*`, `--rl-motion-*`, ...),
// named exactly as generated/tokens.css names them. Ramp entries are handled above.
const ROLE_LINES: string[] = [];
const MOTION_VARS: string[] = [];
for (const [path, token] of Object.entries(DESIGN)) {
  if (path.startsWith("$") || path.startsWith("ramp.")) continue;
  const name = `--rl-${path.replace(/\./g, "-")}`;
  const v = token.$value;
  switch (token.$type) {
    case "color":
      ROLE_LINES.push(`${name}: light-dark(${lc(v.light)}, ${lc(v.dark)});`);
      break;
    case "dimension":
    case "number":
    case "float":
      ROLE_LINES.push(`${name}: ${v};`);
      break;
    case "em":
      ROLE_LINES.push(`${name}: ${v};`);
      break;
    case "duration":
      ROLE_LINES.push(`${name}: ${v};`);
      MOTION_VARS.push(name);
      break;
    case "cubicBezier":
      ROLE_LINES.push(`${name}: cubic-bezier(${(v as number[]).join(", ")});`);
      break;
    case "fontFamily":
      ROLE_LINES.push(`${name}: ${fontList(v)};`);
      break;
    case "typography":
      for (const [key, sub] of Object.entries(v as Record<string, any>)) {
        const sn = `${name}-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
        ROLE_LINES.push(`${sn}: ${key === "fontFamily" ? fontList(sub) : sub};`);
      }
      break;
    case "shadow":
      if (Array.isArray(v)) {
        // Layered shadow (sm, md, ...): one custom property holding every layer, each colour per theme as
        // generated/tokens.css writes it. The UnoCSS theme keeps the light colour only (shadowLayers above).
        ROLE_LINES.push(
          `${name}: ${v
            .map(
              (l: any) =>
                `${l.inset ? "inset " : ""}${l.offsetX} ${l.offsetY} ${l.blur} ${l.spread} light-dark(${lc(l.color.light)}, ${lc(l.color.dark)})`,
            )
            .join(", ")};`,
        );
        break;
      }
      ROLE_LINES.push(`${name}-offset-x: ${v.offsetX};`);
      ROLE_LINES.push(`${name}-offset-y: ${v.offsetY};`);
      ROLE_LINES.push(`${name}-blur: ${v.blur};`);
      ROLE_LINES.push(`${name}-spread: ${v.spread};`);
      ROLE_LINES.push(`${name}-color: light-dark(${lc(v.color.light)}, ${lc(v.color.dark)});`);
      ROLE_LINES.push(
        `${name}: ${v.offsetX} ${v.offsetY} ${v.blur} ${v.spread} light-dark(${lc(v.color.light)}, ${lc(v.color.dark)});`,
      );
      break;
    default:
      throw new Error(`@rimelight/design: unsupported token type "${token.$type}" at ${path}`);
  }
}

// light-dark() is resolved where a variable is declared once it is lowered for older browsers, so a subtree with
// its own data-theme must declare the colour variables again to resolve them for its own scheme.
const schemeLines = (lines: string[]) => lines.filter((line) => line.includes("light-dark("));

const REDUCED_MOTION_CSS =
  MOTION_VARS.length > 0
    ? `@media (prefers-reduced-motion: reduce) {\n  :root {\n${MOTION_VARS.map((n) => `    ${n}: 0ms;`).join("\n")}\n  }\n}`
    : "";

const SHADES = {
  "50": [0.985, 0.1, 0.145, 0.2],
  "100": [0.965, 0.25, 0.2, 0.35],
  "200": [0.925, 0.45, 0.28, 0.55],
  "300": [0.85, 0.7, 0.35, 0.75],
  "400": [0.72, 0.9, 0.44, 0.9],
  "500": [0.55, 1, 0.53, 1],
  "600": [0.44, 0.9, 0.61, 0.85],
  "700": [0.35, 0.75, 0.69, 0.7],
  "800": [0.27, 0.6, 0.77, 0.55],
  "900": [0.2, 0.45, 0.86, 0.4],
  "950": [0.145, 0.3, 0.93, 0.25],
} as const;

const SHADE_ENTRIES = Object.entries(SHADES);

// The control-size keys (xs, sm, md, lg, xl) of size.control.*: the spec's controlSize scale, without its prefix.
const CONTROL_KEYS = Object.keys(tokenScale("size.control"));

// Role colours (ST3.2). The design package names each colour by role. The utility key is the
// role without its group: `surface.raised` -> `surface-raised`, `text.primary` -> `ink`
// (the palette `primary` already owns that name), `accent.default` -> `accent`, `focus.ring` -> `focus`.
// Each one is a theme colour, so `bg-surface-raised`, `text-muted` and `ring-focus` work.
const ROLE_PATH = /^color\.(surface|text|border|accent|focus|status|disabled)\.(.+)$/;
const roleKeyFor = (path: string): string | undefined => {
  if (path === "color.on-scrim") return "on-scrim";
  const m = ROLE_PATH.exec(path);
  if (!m) return undefined;
  const group = m[1]!;
  const rest = m[2]!;
  if (group === "text") return rest === "primary" ? "ink" : rest;
  if (group === "accent" && rest === "default") return "accent";
  if (group === "focus") return "focus";
  return `${group}-${rest}`;
};

// Role key -> the CSS variable that holds its light/dark value (generated/tokens.css).
export const ROLE_VARS: Record<string, string> = {};
for (const [path, token] of Object.entries(DESIGN)) {
  const key = token.$type === "color" ? roleKeyFor(path) : undefined;
  if (key) ROLE_VARS[key] = `--rl-${path.replace(/\./g, "-")}`;
}

// Intent slot -> role. A slot without a role keeps its neutral shade from the legacy table.
// `bg-elevated` therefore resolves to the same colour as the Rust `surface-raised`.
type IntentSlot = "text" | "bg" | "border" | "ring";
const INTENT_ROLES: Record<string, Partial<Record<IntentSlot, string>>> = {
  default: { text: "ink", bg: "surface-base", border: "border-subtle", ring: "focus" },
  muted: { text: "muted", bg: "surface-hover", border: "border-subtle", ring: "focus" },
  elevated: { text: "ink", bg: "surface-raised", border: "border-subtle", ring: "focus" },
  accented: { text: "ink", bg: "surface-pressed", border: "border-strong", ring: "focus" },
  dimmed: { text: "faint", bg: "surface-sunken", border: "border-subtle", ring: "focus" },
};

/**
 * Legacy intent table: neutral shades by slot. Intents in this table with no role
 * (`toned`, `highlighted`, `inverted`) are deprecated: their slots stay on shades, and
 * they will be removed in the next major version. Use roles instead.
 * @deprecated Use role utilities (`bg-surface-raised`, `text-muted`, `ring-focus`, ...).
 */
export const INTENTS: Record<string, Record<string, string>> = {
  default: { text: "800", bg: "50", border: "200", ring: "300" },
  muted: { text: "600", bg: "100", border: "200", ring: "300" },
  elevated: { text: "800", bg: "200", border: "300", ring: "400" },
  accented: { text: "900", bg: "300", border: "400", ring: "500" },
  dimmed: { text: "500", bg: "100", border: "200", ring: "400" },
  /** @deprecated No role yet. Use `surface-hover` or another role. */
  toned: { text: "800", bg: "200", border: "300", ring: "600" },
  /** @deprecated No role yet. Use `ink` with a role surface. */
  highlighted: { text: "950", bg: "200", border: "800", ring: "950" },
  /** @deprecated No role yet. Use `surface-overlay` or `ink` explicitly. */
  inverted: { text: "50", bg: "950", border: "800", ring: "700" },
};

// Tone utility -> the arbitrary-value class it expands to (set by the rl-color-<c> rule).
const TONE_VARIABLE: Record<string, string> = {
  "bg-tone": "bg-[var(--rl-bg)]",
  "bg-tone-hover": "bg-[var(--rl-bg-hover)]",
  "text-tone": "text-[var(--rl-text)]",
  "border-tone": "border-[var(--rl-border)]",
  "ring-tone": "ring-[var(--rl-ring)]",
  "outline-tone": "outline-[var(--rl-ring)]",
  "text-tone-base": "text-[var(--rl-bg)]",
  "fill-tone": "fill-[var(--rl-bg)]",
  "stroke-tone": "stroke-[var(--rl-bg)]",
};

const createThemeShades = (name: string) => ({
  DEFAULT: `var(--rl-${name}-500)`,
  ...Object.fromEntries(SHADE_ENTRIES.map(([s]) => [s, `var(--rl-${name}-${s})`])),
});

const createOklchShadeGetter = ([c, h]: readonly [number, number]) => {
  const oklch = (l: number, factor: number) => `oklch(${l} ${(factor * c).toFixed(3)} ${h})`;
  return (_: string, [l1, c1, l2, c2]: readonly [number, number, number, number]) => [
    oklch(l1, c1),
    oklch(l2, c2),
  ];
};

const createCustomShadeGetter = (val: any) => {
  const isSplit = "light" in val || "dark" in val;
  const light = (isSplit ? val.light : val) ?? {};
  const dark = (isSplit ? val.dark : light) ?? light;
  const fallback = light["500"] ?? Object.values(light)[0] ?? "oklch(0.55 0.15 0)";
  return (s: string) => [light[s] ?? fallback, dark[s] ?? fallback];
};

function resolveTokens(custom: Record<string, ColorModeInput> = {}) {
  const themeColors: Record<string, Record<string, string>> = {};
  const tokenVarLines: string[] = [];

  for (const [name, val] of Object.entries({ ...PALETTES, ...custom })) {
    themeColors[name] = createThemeShades(name);

    // A built-in palette takes its shades from @rimelight/design unless the caller passed
    // the same name in `colors`, which then wins and goes through the OKLCH/custom path.
    const designRamp = Object.hasOwn(custom, name) ? undefined : DESIGN_RAMPS[name];
    if (designRamp) {
      for (const [s] of SHADE_ENTRIES) {
        const pair = designRamp[s];
        if (!pair) throw new Error(`@rimelight/design: ramp ${name} has no shade ${s}`);
        tokenVarLines.push(`--rl-${name}-${s}: light-dark(${lc(pair.light)}, ${lc(pair.dark)});`);
      }
      continue;
    }

    const getShade = Array.isArray(val)
      ? createOklchShadeGetter(val)
      : createCustomShadeGetter(val);

    for (const [s, coords] of SHADE_ENTRIES) {
      const [light, dark] = getShade(s, coords as any);
      tokenVarLines.push(`--rl-${name}-${s}: light-dark(${light}, ${dark});`);
    }
  }

  return { themeColors, tokenVarLines };
}

const ROLE_COLORS = Object.fromEntries(
  Object.entries(ROLE_VARS).map(([key, v]) => [key, `var(${v})`]),
);

// UnoCSS theme scales, read from generated/tokens.json instead of the UnoCSS defaults. The values are the same
// (see the comparison in the design package's audit notes). Numeric scales (spacing N, opacity, z-index, duration)
// need no theme: UnoCSS computes them from the number.
const bezier = (v: number[]): string => `cubic-bezier(${v.join(", ")})`;
const stringScale = (group: string): Record<string, string> =>
  Object.fromEntries(Object.entries(tokenScale(group)).map(([k, v]) => [k, String(v)]));
const only = (scale: Record<string, any>, keys: string[]): Record<string, any> =>
  Object.fromEntries(keys.filter((k) => k in scale).map((k) => [k, scale[k]]));
const SCALE_THEME = {
  spacing: { DEFAULT: DESIGN["space.unit"]!.$value as string },
  text: Object.fromEntries(
    Object.entries(tokenScale("font-size")).map(([k, v]) => [
      k,
      { fontSize: v.fontSize as string, lineHeight: String(v.lineHeight) },
    ]),
  ),
  fontWeight: stringScale("font-weight"),
  leading: stringScale("leading"),
  tracking: stringScale("tracking"),
  radius: withDefault(
    only(tokenScale("radius"), ["none", "xs", "sm", "md", "lg", "xl", "2xl", "3xl", "default"]),
  ),
  shadow: Object.fromEntries(
    Object.entries(tokenScale("shadow"))
      .filter(([, v]) => Array.isArray(v))
      .map(([k, v]) => [k === "default" ? "DEFAULT" : k, shadowLayers(v)]),
  ),
  blur: withDefault(tokenScale("blur")),
  breakpoint: tokenScale("breakpoint"),
  ease: {
    DEFAULT: bezier(DESIGN["motion.ease-in-out"]!.$value),
    linear: bezier(DESIGN["motion.ease-linear"]!.$value),
    in: bezier(DESIGN["motion.ease-in"]!.$value),
    out: bezier(DESIGN["motion.ease-out"]!.$value),
    "in-out": bezier(DESIGN["motion.ease-in-out"]!.$value),
  },
};

// The closed state vocabulary (spec `states`, utilities.generated.ts). A state's selector is its native pseudo-class
// (`web`) and its `data-<name>` attribute, one of which the component sets; `:is(...)` joins them. A complement
// is the negation of the state it names (`unselected` is `:not(selected)`). Each name is a variant (`checked:`) and
// `group-<name>` is the same selector under the root's `group` marker.
const STATE_BY_NAME = new Map<string, UiStateDef>(UI_STATES.map((st) => [st.name, st]));
export function stateCondition(name: string): string {
  const st = STATE_BY_NAME.get(name);
  if (!st) throw new Error(`@rimelight/ui: ${name} is not a state`);
  if (st.complementOf !== undefined) return `:not(${stateCondition(st.complementOf)})`;
  const parts = [...(st.web ?? []), ...(st.attribute ? [`[${st.attribute}]`] : [])];
  return parts.length === 1 ? parts[0]! : `:is(${parts.join(",")})`;
}
const stateVariant = (matcher: string) => {
  for (const name of STATE_BY_NAME.keys()) {
    if (!matcher.startsWith(`${name}:`)) continue;
    const condition = stateCondition(name);
    return {
      matcher: matcher.slice(name.length + 1),
      selector: (s: string) => `${s}${condition}`,
    };
  }
  return undefined;
};
const groupStateVariant = (matcher: string) => {
  const m = /^group-([a-z][a-z-]*):/.exec(matcher);
  if (!m || !STATE_BY_NAME.has(m[1]!)) return;
  const condition = stateCondition(m[1]!);
  return {
    matcher: matcher.slice(m[0].length),
    selector: (s: string) => `.group${condition} ${s}`,
  };
};

export function rimelightUiPreset({ colors, icons, fonts, presets = {} }: UIConfig = {}): Preset {
  const { themeColors, tokenVarLines } = resolveTokens(colors);
  const webFontsPreset =
    presets.fonts !== false && fonts !== false ? resolveWebFontsPreset(fonts) : null;

  return {
    name: "rimelight-ui",
    outputToCssLayers: true,
    safelist: [
      ...Object.keys(themeColors).map((c) => `rl-color-${c}`),
      ...Object.values(DEFAULT_ICONS),
      ...Object.values(icons ?? {})
        .map(toIconClass)
        .filter((c) => c.startsWith("i-")),
    ],
    presets: [
      presets.wind !== false && presetWind4(),
      presets.typography !== false && presetTypography(),
      presets.icons !== false &&
        presetIcons({
          // The Rimelight collection (README 4.5). Lucide is imported from this package's own dependency: the default
          // loader resolves @iconify-json/lucide from the host app, which then needs it installed to get any icon.
          collections: {
            lucide: () =>
              import("@iconify-json/lucide/icons.json", { with: { type: "json" } }).then(
                (m) => m.default,
              ),
            rimelight: () =>
              import("@rimelight/design/icons.json", { with: { type: "json" } }).then(
                (m) => m.default,
              ),
          },
        }),
      webFontsPreset,
      {
        name: "rimelight-theme",
        theme: {
          ...SCALE_THEME,
          spacing: { md: "1rem", ...SCALE_THEME.spacing },
          colors: { ...themeColors, ...ROLE_COLORS, scrim: "#000000" },
        },
      },
    ].filter(Boolean) as Preset[],
    shortcuts: [
      // Tone utilities (spec/utilities.json, family `tone`): the component's `color` palette through the
      // --rl-* variables that the rl-color-<c> rule sets. Each expands to the bracket form, so the CSS is the
      // same as `bg-[var(--rl-bg)]`. `outline-tone` uses the shade-500 ring variable (no separate outline variable).
      [
        /^(bg-tone|bg-tone-hover|text-tone|text-tone-base|border-tone|ring-tone|outline-tone|fill-tone|stroke-tone)(?:\/(\d+))?$/,
        ([, name, alpha]) => {
          const target = TONE_VARIABLE[name!];
          return alpha ? `${target}/${alpha}` : target;
        },
      ],
      [
        /^(text|bg|ring|border)-([a-z-]+)(?:\/(\d+))?$/,
        ([, p, n, o]) => {
          const role = INTENT_ROLES[n!]?.[p as IntentSlot];
          if (role) return `${p}-[var(${ROLE_VARS[role]})]${o ? `/${o}` : ""}`;
          const s = INTENTS[n!]?.[p!];
          if (!s) return;
          const base = `${p}-neutral-${s}${o ? `/${o}` : ""}`;
          return p === "bg" && n === "inverted" ? `${base} text-neutral-50` : base;
        },
      ],
    ],
    rules: [
      // Token-backed sizes (spec controlSize and headerSize): `h-control-md`, `min-w-control-lg`, `size-control-xs`,
      // `h-header`, `pt-header`. They read the variables tokens.css writes (--rl-size-control-*), so the CSS is the same
      // as the old `h-[var(--rl-size-control-md)]` form. The header reads --rl-header-height, which the web measures at
      // run time and which defaults to size.header.
      [
        new RegExp(`^(h|min-h|min-w|size)-control-(${CONTROL_KEYS.join("|")})$`),
        ([, prop, key]) => {
          const value = `var(--rl-size-control-${key})`;
          if (prop === "size") return { width: value, height: value };
          if (prop === "h") return { height: value };
          return { [prop === "min-h" ? "min-height" : "min-width"]: value };
        },
      ],
      [
        /^(h|min-h|pt)-header$/,
        ([, prop]) => {
          const value = "var(--rl-header-height)";
          if (prop === "pt") return { "padding-top": value };
          return { [prop === "h" ? "height" : "min-height"]: value };
        },
      ],
      [
        /^rl-color-([\w-]+)$/,
        ([, c]) => {
          const v500 = `var(--rl-${c}-500)`;
          const v600 = `var(--rl-${c}-600)`;
          return {
            "--rl-bg": v500,
            "--rl-ring": v500,
            "--rl-border": v500,
            "--rl-bg-hover": v600,
            "--rl-text": v600,
          };
        },
      ],
    ],
    // The state variants run before UnoCSS's own variants of the same names (checked, open, first, ...), and
    // multiPass lets one chain apply several of them (`hover:unselected:`). Both are needed; see core.test.ts.
    variants: [
      { name: "rl-group-state", match: groupStateVariant, order: -100000, multiPass: true },
      { name: "rl-state", match: stateVariant, order: -100000, multiPass: true },
    ],
    preflights: [
      {
        getCSS: () => `
/* Select menu: at most --rl-select-max-visible rows tall (maxVisible), opening above the trigger when the menu would
   cross bottomLimit (data-menu-above). The decorations of the chosen item show in the trigger, not twice. */
select[data-slot="select"]::picker(select) {
  max-height: calc(var(--rl-select-max-visible, 8) * var(--rl-select-row-height, 36px));
  overflow-y: auto;
}
select[data-slot="select"][data-menu-above]::picker(select) {
  position-area: block-start;
}
select[data-slot="select"] selectedcontent [data-item-deco] {
  display: none;
}
/* Item decorations (avatar, icon, badge) keep their size in a row; the clear control is a small dimmed button. */
select[data-slot="select"] [data-item-deco] {
  flex-shrink: 0;
}
select[data-slot="select"] [data-slot="clear"] {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border-radius: 0.125rem;
  opacity: 0.6;
}
select[data-slot="select"] [data-slot="clear"]:hover {
  opacity: 1;
}
/* Grid: a fixed row step (cellHeight) sets the row height; otherwise rows take their content. */
[data-fixed-rows] {
  grid-auto-rows: var(--rl-grid-row-height);
}
/* Popover content: an explicit padding or a stacking gap (contentPadding / contentSpacing) overrides the theme. */
[data-slot="content"][data-padded] {
  padding: var(--rl-content-padding);
}
[data-slot="content"][data-stacked] {
  display: flex;
  flex-direction: column;
  gap: var(--rl-content-gap);
}
@keyframes rl-progress-sweep {
  from { transform: translateX(0); }
  to { transform: translateX(calc(100% / 3 * 7)); }
}
@media (prefers-reduced-motion: no-preference) {
  [data-part="indicator"][data-indeterminate] {
    animation: rl-progress-sweep var(--rl-motion-loop, 1.5s) ease-in-out infinite alternate;
  }
}
@keyframes marquee-left {
  from { transform: translateX(0); }
  to { transform: translateX(calc(-100% - var(--marquee-gap, 1rem))); }
}
@keyframes marquee-right {
  from { transform: translateX(calc(-100% - var(--marquee-gap, 1rem))); }
  to { transform: translateX(0); }
}
@keyframes marquee-up {
  from { transform: translateY(0); }
  to { transform: translateY(calc(-100% - var(--marquee-gap, 1rem))); }
}
@keyframes marquee-down {
  from { transform: translateY(calc(-100% - var(--marquee-gap, 1rem))); }
  to { transform: translateY(0); }
}
.animate-marquee,
.animate-marquee-left {
  animation: marquee-left 40s linear infinite;
}
.animate-marquee-right {
  animation: marquee-right 40s linear infinite;
}
.animate-marquee-up {
  animation: marquee-up 40s linear infinite;
}
.animate-marquee-down {
  animation: marquee-down 40s linear infinite;
}

:root[data-theme="dark"] .rl-img-light,
        [data-theme="dark"] .rl-img-light,
        [data-theme="dark"] .rl-image-color-mode .rl-img-light,
        .rl-image-color-mode[data-theme="dark"] .rl-img-light {
          display: none !important;
        }

        :root[data-theme="dark"] .rl-img-dark,
        [data-theme="dark"] .rl-img-dark,
        [data-theme="dark"] .rl-image-color-mode .rl-img-dark,
        .rl-image-color-mode[data-theme="dark"] .rl-img-dark {
          display: block !important;
        }

        :root[data-theme="light"] .rl-img-light,
        [data-theme="light"] .rl-img-light,
        [data-theme="light"] .rl-image-color-mode .rl-img-light,
        .rl-image-color-mode[data-theme="light"] .rl-img-light {
          display: block !important;
        }

        :root[data-theme="light"] .rl-img-dark,
        [data-theme="light"] .rl-img-dark,
        [data-theme="light"] .rl-image-color-mode .rl-img-dark,
        .rl-image-color-mode[data-theme="light"] .rl-img-dark {
          display: none !important;
        }

        @media (prefers-color-scheme: dark) {
          :root:not([data-theme="light"]) .rl-img-light {
            display: none !important;
          }
          :root:not([data-theme="light"]) .rl-img-dark {
            display: block !important;
          }
          :root:not([data-theme="light"]) [data-theme="light"] .rl-img-light {
            display: block !important;
          }
          :root:not([data-theme="light"]) [data-theme="light"] .rl-img-dark {
            display: none !important;
          }
        }

        @supports (background-image: light-dark(none, none)) {
          .rl-image-color-mode {
            background-image: light-dark(var(--rl-img-light), var(--rl-img-dark));
            background-size: cover;
            background-position: center;
            background-repeat: no-repeat;
          }
          .rl-image-color-mode > .rl-img-light,
          .rl-image-color-mode > .rl-img-dark {
            opacity: 0 !important;
            visibility: hidden !important;
          }
        }

.rl-steps-list {
          list-style: none;
          counter-reset: rl-step 0;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
        }
        .rl-steps-list > li {
          counter-increment: rl-step;
          position: relative;
          padding-left: 2.625rem;
          padding-bottom: 1.75rem;
          margin: 0;
        }
        .rl-steps-list > li:last-child {
          padding-bottom: 0;
        }
        .rl-steps-list > li::before {
          content: counter(rl-step);
          position: absolute;
          left: 0;
          top: 0.125rem;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 1.75rem;
          height: 1.75rem;
          border-radius: 9999px;
          font-size: 0.75rem;
          font-weight: 700;
          line-height: 1;
          color: var(--rl-neutral-50);
          background-color: var(--rl-bg);
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
          z-index: 1;
        }
        .rl-steps-list > li::after {
          content: '';
          position: absolute;
          left: calc(0.875rem - 1px);
          top: calc(1.75rem + 0.375rem);
          bottom: 0;
          width: 2px;
          background-color: var(--rl-neutral-200);
        }
        .rl-steps-list > li:last-child::after {
          display: none;
        }
        .rl-steps-list > li > :first-child {
          margin-top: 0;
        }
        [data-size="xs"] .rl-steps-list > li {
          padding-left: 1.75rem;
          padding-bottom: 1rem;
        }
        [data-size="xs"] .rl-steps-list > li::before {
          width: 1.125rem;
          height: 1.125rem;
          font-size: 0.5625rem;
        }
        [data-size="xs"] .rl-steps-list > li::after {
          left: calc(0.5625rem - 1px);
          top: calc(1.125rem + 0.375rem);
        }
        [data-size="sm"] .rl-steps-list > li {
          padding-left: 2rem;
          padding-bottom: 1.25rem;
        }
        [data-size="sm"] .rl-steps-list > li::before {
          width: 1.375rem;
          height: 1.375rem;
          font-size: 0.625rem;
        }
        [data-size="sm"] .rl-steps-list > li::after {
          left: calc(0.6875rem - 1px);
          top: calc(1.375rem + 0.375rem);
        }
        [data-size="lg"] .rl-steps-list > li {
          padding-left: 3.25rem;
          padding-bottom: 2.25rem;
        }
        [data-size="lg"] .rl-steps-list > li::before {
          width: 2.25rem;
          height: 2.25rem;
          font-size: 0.875rem;
        }
        [data-size="lg"] .rl-steps-list > li::after {
          left: calc(1.125rem - 1px);
          top: calc(2.25rem + 0.375rem);
        }
        [data-size="xl"] .rl-steps-list > li {
          padding-left: 3.75rem;
          padding-bottom: 2.75rem;
        }
        [data-size="xl"] .rl-steps-list > li::before {
          width: 2.75rem;
          height: 2.75rem;
          font-size: 1rem;
        }
        [data-size="xl"] .rl-steps-list > li::after {
          left: calc(1.375rem - 1px);
          top: calc(2.75rem + 0.375rem);
        }
`,
      },
      {
        getCSS: () => {
          const lines = schemeLines([...tokenVarLines, ...ROLE_LINES]).join("\n  ");
          const SCHEME_CSS = ["dark", "light"]
            .map(
              (scheme) => `[data-theme="${scheme}"] {\n  color-scheme: ${scheme};\n  ${lines}\n}`,
            )
            .join("\n");
          return `:root {
  color-scheme: light dark;
  --rl-header-height: var(--rl-size-header);
  --rl-container: 90rem;
  ${tokenVarLines.join("\n  ")}
  ${ROLE_LINES.join("\n  ")}
}
${REDUCED_MOTION_CSS}
${SCHEME_CSS}
body { background-color: var(--rl-neutral-50); color: var(--rl-neutral-950); }

/* Sticky surfaces: the container is the sticky element itself (see sticky-surface theme). */
@container rl-sticky scroll-state(stuck: top) {
  .rl-sticky-shadow {
    box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1), 0 1px 4px 0 rgba(0, 0, 0, 0.06);
    border-bottom: 1px solid rgba(0, 0, 0, 0.06);
  }
}
@media (prefers-color-scheme: dark) {
  @container rl-sticky scroll-state(stuck: top) {
    .rl-sticky-shadow {
      box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.4), 0 1px 4px 0 rgba(0, 0, 0, 0.2);
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }
  }
}

/* Text selection uses the primary colour. */
::selection {
  background-color: var(--rl-primary-500);
  color: var(--rl-color-text-on-accent);
}

/* Reduced motion - disable all animations for users who prefer it */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}

/* Customizable select: the picker and its options are styled here, since UnoCSS can't target ::picker(select). */
select.rl-select {
  appearance: base-select;
  color: var(--rl-neutral-950);
}
select.rl-select::picker(select) {
  appearance: base-select;
  border: 1px solid var(--rl-border);
  border-radius: 0.5rem;
  background: var(--rl-neutral-50);
  color: var(--rl-neutral-950);
  box-shadow: 0 10px 24px rgb(0 0 0 / 0.12);
  padding: 0.25rem;
  opacity: 0;
  transition: all 0.15s allow-discrete;
}
select.rl-select:open::picker(select) {
  opacity: 1;
}
@starting-style {
  select.rl-select:open::picker(select) {
    opacity: 0;
  }
}
select.rl-select > button {
  font: inherit;
  color: inherit;
  text-align: start;
}
select.rl-select selectedcontent {
  display: block;
  min-width: 0;
}
select.rl-select[data-variant="icon"] selectedcontent {
  display: none;
}
select.rl-select[data-variant="icon"]::picker-icon {
  display: none;
}
select.rl-select[data-variant="icon"] {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
select.rl-select[data-variant="icon"] > button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}
select.rl-select[data-variant="icon"] [data-slot="leading"] {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto;
}
select.rl-select::picker-icon {
  display: none;
}
select.rl-select [data-slot="chevron"] {
  transition: rotate 0.15s;
}
select.rl-select:open [data-slot="chevron"] {
  rotate: 180deg;
}
select.rl-select option {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.375rem;
  cursor: pointer;
  background: transparent;
}
select.rl-select option:hover,
select.rl-select option:focus {
  background: color-mix(in oklab, var(--rl-primary-500) 15%, transparent);
  outline: none;
}
select.rl-select option:checked {
  font-weight: 600;
  color: var(--rl-primary-600);
}
select.rl-select option::checkmark {
  order: 1;
  margin-left: auto;
  color: var(--rl-primary-500);
}

/* Global focus-visible ring for consistent keyboard focus */
:focus-visible {
  outline: 2px solid var(--rl-primary-500);
  outline-offset: 2px;
}

/* Enhanced touch targets for primary interactive elements */
@media (pointer: coarse) {
  button:not(:disabled),
  [role="button"]:not(:disabled),
  a[href] {
    min-width: 44px;
    min-height: 44px;
  }
}

/* Improve skip link visibility */
.skip-link:focus-visible {
  position: absolute;
  top: 1rem;
  left: 1rem;
  z-index: 9999;
  padding: 0.75rem 1.5rem;
  background: var(--rl-primary-600);
  color: white;
  border-radius: 0.5rem;
  font-weight: 600;
  text-decoration: none;
}

@keyframes carousel {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(350%); }
}
@keyframes carousel-inverse {
  0% { transform: translateX(350%); }
  100% { transform: translateX(-100%); }
}
@keyframes swing {
  0%, 100% { transform: translateX(-50%); }
  50% { transform: translateX(250%); }
}
@keyframes elastic {
  0% { transform: scaleX(0.1) translateX(-100%); }
  50% { transform: scaleX(0.7) translateX(100%); }
  100% { transform: scaleX(0.1) translateX(350%); }
}`;
        },
      },
    ],
  };
}
