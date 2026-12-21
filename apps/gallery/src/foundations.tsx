import type { Component } from "solid-js";
import { For, Show, createSignal, onSettled } from "solid-js";
import { Dynamic, isServer, type JSX } from "@solidjs/web";
import tokens from "@rimelight/design/tokens.json" with { type: "json" };
import icons from "@rimelight/design/icons.json" with { type: "json" };

// Foundations are built from generated/tokens.json and generated/icons.json only (no hand-typed values).

interface TokenRecord {
  $type: string;
  $value: unknown;
}

interface ModeValue {
  light: string;
  dark: string;
}

const TOKENS = tokens as unknown as Record<string, TokenRecord>;

/** Tokens whose key starts with `prefix`, in key order. */
function tokensWith(prefix: string): [string, TokenRecord][] {
  return Object.entries(TOKENS).filter(([key]) => key.startsWith(prefix) && !key.startsWith("$"));
}

/** A colour token as light and dark values. A plain value is the same in both modes. */
function modeValue(value: unknown): ModeValue {
  if (value && typeof value === "object" && "light" in value) {
    const mode = value as { light: unknown; dark?: unknown };
    return { light: String(mode.light), dark: String(mode.dark ?? mode.light) };
  }
  return { light: String(value), dark: String(value) };
}

// ---------- contrast (WCAG 2.x relative luminance) ----------

function hexToRgb(value: string): [number, number, number] | undefined {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim())?.[1];
  if (!hex) return undefined;
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((c) => c + c)
          .join("")
      : hex;
  return [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16)) as [
    number,
    number,
    number,
  ];
}

function luminance([r, g, b]: [number, number, number]): number {
  const [lr, lg, lb] = [r, g, b].map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

export function contrastRatio(a: string, b: string): number | undefined {
  const rgbA = hexToRgb(a);
  const rgbB = hexToRgb(b);
  if (!rgbA || !rgbB) return undefined;
  const [hi, lo] = [luminance(rgbA), luminance(rgbB)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const CONTRAST_PAIRS: [string, string][] = [
  ["color.text.primary", "color.surface.base"],
  ["color.text.muted", "color.surface.base"],
  ["color.text.faint", "color.surface.base"],
  ["color.text.primary", "color.surface.raised"],
  ["color.text.on-accent", "color.accent.fill"],
  ...["danger", "info", "neutral", "success", "warning"].map((status): [string, string] => [
    `color.status.${status}-text`,
    `color.status.${status}-surface`,
  ]),
];

// ---------- pages ----------

function Motion() {
  const [atEnd, setAtEnd] = createSignal(false);
  const duration = (name: string) =>
    Number(String(TOKENS[`motion.${name}`]?.$value ?? "0").replace(/ms$/, ""));
  return (
    <Page title="Motion">
      <p class="gallery-muted">
        Fast {duration("fast")} ms, base {duration("base")} ms, slow {duration("slow")} ms.
      </p>
      <div
        style={{
          position: "relative",
          height: "48px",
          background: "var(--rl-color-surface-sunken)",
          "border-radius": "var(--rl-radius-surface)",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: "8px",
            left: atEnd() ? "calc(100% - 40px)" : "8px",
            width: "32px",
            height: "32px",
            background: "var(--rl-color-accent-fill)",
            "border-radius": "var(--rl-radius-control)",
            transition: "left var(--rl-motion-base) var(--rl-motion-ease-in-out)",
          }}
        />
      </div>
      <button type="button" class="gallery-chip" onClick={() => setAtEnd(!atEnd())}>
        Play
      </button>
    </Page>
  );
}

function About() {
  let dialog: HTMLDialogElement | undefined;
  return (
    <Page title="About">
      <button type="button" class="gallery-chip" onClick={() => dialog?.showModal()}>
        Open About
      </button>
      <dialog ref={(el: HTMLDialogElement) => (dialog = el)}>
        <h2>Rimelight</h2>
        <p class="gallery-muted">Version 0.1.0</p>
        <form method="dialog">
          <button type="submit" class="gallery-chip">
            Close
          </button>
        </form>
      </dialog>
    </Page>
  );
}

function Page(props: { title: string; note?: string; children: JSX.Element }) {
  let section: HTMLElement | undefined;
  onSettled(() => {
    if (!isServer) section?.setAttribute("data-hydrated", "");
  });
  return (
    <section ref={(el: HTMLElement) => (section = el)} class="gallery-foundation">
      <h1 class="gallery-foundation-title">{props.title}</h1>
      <Show when={props.note}>{(note) => <p class="gallery-muted">{note()}</p>}</Show>
      {props.children}
    </section>
  );
}

function Ramps() {
  const palettes = new Map<string, { step: number; key: string; value: ModeValue }[]>();
  for (const [key, token] of tokensWith("ramp.")) {
    const [, palette, step] = key.split(".");
    if (!palette || !step) continue;
    const list = palettes.get(palette) ?? [];
    list.push({ step: Number(step), key, value: modeValue(token.$value) });
    palettes.set(palette, list);
  }
  const rows = [...palettes.entries()].map(([palette, steps]) => ({
    palette,
    steps: steps.sort((a, b) => a.step - b.step),
  }));

  return (
    <Page
      title="Ramps"
      note="Each palette's shades, light and dark. Read from ramp.* in tokens.json."
    >
      <For each={rows}>
        {(row) => (
          <div class="gallery-ramp">
            <h2 class="gallery-row-title">{row.palette}</h2>
            <div class="gallery-swatches">
              <For each={row.steps}>
                {(shade) => (
                  <div class="gallery-swatch" title={shade.key}>
                    <span class="gallery-swatch-chip" style={{ background: shade.value.light }} />
                    <span class="gallery-swatch-chip" style={{ background: shade.value.dark }} />
                    <code>{shade.step}</code>
                  </div>
                )}
              </For>
            </div>
          </div>
        )}
      </For>
    </Page>
  );
}

function Roles() {
  const roles = [...tokensWith("color."), ...tokensWith("extension.")].filter(
    ([key]) => !key.startsWith("color.palette."),
  );
  return (
    <Page
      title="Roles"
      note="Semantic colour roles, light and dark. Read from color.* and extension.* in tokens.json."
    >
      <table class="gallery-table">
        <thead>
          <tr>
            <th>Role</th>
            <th>Light</th>
            <th>Dark</th>
          </tr>
        </thead>
        <tbody>
          <For each={roles}>
            {([key, token]) => {
              const value = modeValue(token.$value);
              return (
                <tr>
                  <td>
                    <code>{key}</code>
                  </td>
                  <td>
                    <span class="gallery-swatch-chip" style={{ background: value.light }} />{" "}
                    <code>{value.light}</code>
                  </td>
                  <td>
                    <span class="gallery-swatch-chip" style={{ background: value.dark }} />{" "}
                    <code>{value.dark}</code>
                  </td>
                </tr>
              );
            }}
          </For>
        </tbody>
      </table>
    </Page>
  );
}

function Contrast() {
  const rows = CONTRAST_PAIRS.map(([fg, bg]) => {
    const fgValue = TOKENS[fg]?.$value;
    const bgValue = TOKENS[bg]?.$value;
    const light =
      fgValue && bgValue
        ? contrastRatio(modeValue(fgValue).light, modeValue(bgValue).light)
        : undefined;
    const dark =
      fgValue && bgValue
        ? contrastRatio(modeValue(fgValue).dark, modeValue(bgValue).dark)
        : undefined;
    return { fg, bg, light, dark };
  });
  const format = (ratio: number | undefined) =>
    ratio === undefined ? "n/a" : `${ratio.toFixed(2)}:1`;
  const verdict = (ratio: number | undefined) =>
    ratio === undefined ? "n/a" : ratio >= 4.5 ? "AA" : "fails AA";

  return (
    <Page
      title="Contrast"
      note="Text on surface pairs, computed here from the token values (WCAG 2.x, normal text needs 4.5:1). generated/contrast.md is the checked report."
    >
      <table class="gallery-table">
        <thead>
          <tr>
            <th>Text</th>
            <th>On</th>
            <th>Light</th>
            <th>Dark</th>
          </tr>
        </thead>
        <tbody>
          <For each={rows}>
            {(row) => (
              <tr>
                <td>
                  <code>{row.fg}</code>
                </td>
                <td>
                  <code>{row.bg}</code>
                </td>
                <td>
                  {format(row.light)} {verdict(row.light)}
                </td>
                <td>
                  {format(row.dark)} {verdict(row.dark)}
                </td>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </Page>
  );
}

interface Typography {
  fontFamily?: string[];
  fontSize?: string;
  lineHeight?: string;
  fontWeight?: number;
  letterSpacing?: string;
}

function Type() {
  return (
    <Page title="Type" note="Typography roles from type.* in tokens.json.">
      <For each={tokensWith("type.")}>
        {([key, token]) => {
          const value = token.$value as Typography;
          return (
            <div class="gallery-type">
              <code class="gallery-type-name">{key}</code>
              <p
                class="gallery-type-sample"
                style={{
                  "font-family": (value.fontFamily ?? []).join(", "),
                  "font-size": value.fontSize,
                  "line-height": value.lineHeight,
                  "font-weight": value.fontWeight,
                  "letter-spacing": value.letterSpacing,
                }}
              >
                The quick brown fox jumps over the lazy dog
              </p>
              <span class="gallery-muted">
                {value.fontSize}
                {value.lineHeight ? ` / ${value.lineHeight}` : ""}
                {value.fontWeight ? ` · ${value.fontWeight}` : ""}
              </span>
            </div>
          );
        }}
      </For>
    </Page>
  );
}

/** A dimension in pixels: `16px`, or `0.25rem` at a 16px root. */
function toPixels(value: unknown): number | undefined {
  const match = /^(-?[\d.]+)(px|rem)$/.exec(String(value));
  if (!match) return undefined;
  const number = Number(match[1]);
  return match[2] === "rem" ? number * 16 : number;
}

function Spacing() {
  const rows = tokensWith("space.")
    .map(([key, token]) => ({ key, token: String(token.$value), px: toPixels(token.$value) }))
    .filter((row): row is { key: string; token: string; px: number } => row.px !== undefined)
    .sort((a, b) => a.px - b.px);
  return (
    <Page title="Spacing" note="Spacing scale from space.* in tokens.json.">
      <For each={rows}>
        {(row) => (
          <div class="gallery-space">
            <code class="gallery-type-name">{row.key}</code>
            <span class="gallery-space-bar" style={{ width: `${row.px}px` }} />
            <span class="gallery-muted">
              {row.token} ({row.px}px)
            </span>
          </div>
        )}
      </For>
    </Page>
  );
}

function Radius() {
  return (
    <Page title="Radius" note="Corner radii from radius.* in tokens.json.">
      <div class="gallery-radius-row">
        <For each={tokensWith("radius.")}>
          {([key, token]) => (
            <div class="gallery-radius">
              <span class="gallery-radius-box" style={{ "border-radius": String(token.$value) }} />
              <code>{key}</code>
              <span class="gallery-muted">{String(token.$value)}</span>
            </div>
          )}
        </For>
      </div>
    </Page>
  );
}

interface Shadow {
  offsetX: string;
  offsetY: string;
  blur: string;
  spread?: string;
  inset?: boolean;
  color: unknown;
}

/** shadow.* tokens are a list of layers, but a single-layer token (shadow.overlay) is one object. */
function shadowLayers(value: Shadow | Shadow[]): Shadow[] {
  return Array.isArray(value) ? value : [value];
}

function shadowCss(layers: Shadow[], mode: keyof ModeValue): string {
  return layers
    .map(
      (s) =>
        `${s.inset ? "inset " : ""}${s.offsetX} ${s.offsetY} ${s.blur} ${s.spread ?? "0px"} ${modeValue(s.color)[mode]}`,
    )
    .join(", ");
}

function Shadows() {
  return (
    <Page
      title="Shadows"
      note="Elevation from shadow.* in tokens.json, on a light and a dark surface."
    >
      <div class="gallery-shadow-row">
        <For each={tokensWith("shadow.")}>
          {([key, token]) => {
            const layers = shadowLayers(token.$value as Shadow | Shadow[]);
            return (
              <div class="gallery-shadow">
                <div
                  class="gallery-shadow-box is-light"
                  style={{ "box-shadow": shadowCss(layers, "light") }}
                />
                <div
                  class="gallery-shadow-box is-dark"
                  style={{ "box-shadow": shadowCss(layers, "dark") }}
                />
                <code>{key}</code>
              </div>
            );
          }}
        </For>
      </div>
    </Page>
  );
}

function Icons() {
  const set = icons as unknown as { icons: Record<string, { body: string }> };
  const sizes = tokensWith("icon.").map(([key, token]) => ({ key, px: String(token.$value) }));
  return (
    <Page
      title="Icons"
      note="The icon set (icons.json) and the icon sizes from icon.* in tokens.json."
    >
      <div class="gallery-icon-sizes">
        <For each={sizes}>
          {(size) => (
            <span class="gallery-muted">
              {size.key} {size.px}
            </span>
          )}
        </For>
      </div>
      <div class="gallery-icon-grid">
        <For each={Object.entries(set.icons)}>
          {([name, icon]) => (
            <div class="gallery-icon-cell" title={name}>
              <svg viewBox="0 0 24 24" width="24" height="24" innerHTML={icon.body} />
              <code>{name}</code>
            </div>
          )}
        </For>
      </div>
    </Page>
  );
}

export const FOUNDATION_VIEWS: Record<string, Component> = {
  ramps: Ramps,
  roles: Roles,
  contrast: Contrast,
  type: Type,
  spacing: Spacing,
  radius: Radius,
  shadows: Shadows,
  icons: Icons,
  motion: Motion,
  about: About,
};

/** One foundations page; `slug` is the part after `foundations/`. */
export function Foundation(props: { slug: string }) {
  return <Dynamic component={FOUNDATION_VIEWS[props.slug] ?? Ramps} />;
}
