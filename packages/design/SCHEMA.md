# `tokens.json` schema (ST1.2)

`tokens.json` is the one source of truth for the Rimelight design language (decision D3). It follows the
[DTCG format](https://tr.designtokens.org/format/): every token is an object with `$type` and `$value`, and groups
nest. Rimelight-specific data sits under `$extensions.rimelight`.

`generate.ts` reads it and writes these outputs. Never edit the outputs by hand:

| Output                   | Consumer                                         |
| ------------------------ | ------------------------------------------------ |
| `generated/tokens.css`   | `@rimelight/ui` (CSS variables, `light-dark()`)  |
| `generated/tokens.json`  | `@rimelight/ui` preset (resolved values as data) |
| `crate/ui/tokens.slint`  | Slint apps (`Tokens` global, `ThemeChoice`)      |
| `crate/src/generated.rs` | Rust: constants and the role table               |
| `generated/contrast.md`  | Human review: every checked pair with its ratio  |

Run `node generate.ts` to regenerate. `node generate.ts --check` exits 1 when an output differs from what the source
would produce, or when a contrast check fails.

## Top-level groups

```jsonc
{
  "shades": { ... },      // the shade curve shared by every ramp
  "ramp": { ... },        // one entry per palette (D5: ten palettes)
  "color": { ... },       // roles: what a colour is for, per theme
  "space": { ... },       // dimension tokens
  "radius": { ... },
  "size": { ... },        // control heights per size, component sizes, breakpoint
  "icon": { ... },
  "font": { ... },        // fontFamily tokens
  "type": { ... },        // typography composites
  "motion": { ... },      // duration and cubicBezier tokens
  "shadow": { ... },
  "focus": { ... },
  "component": { ... },   // component tokens (toolbar height and so on)
  "extension": { ... },   // named extensions: brand.sidebar, media.stage, file-kind, zoom
  "$extensions": { "rimelight": { "contrast": { ... } } }
}
```

### `shades`

Shade names are `"50"` to `"950"`. Each shade is `{ "$type": "rimelight.shade", "$value": [lightL, lightChromaFactor, darkL, darkChromaFactor] }`. The
starting values are the web's `SHADES` table in `packages/ui/src/preset.ts`.

### `ramp.<palette>`

```json
"primary": {
  "$type": "rimelight.ramp",
  "$value": { "chroma": 0.21, "hue": 258 },
  "$extensions": { "rimelight": { "pin": { "500": { "light": "#0D7FFF", "dark": "#4DA0FF" } } } }
}
```

- Shade `s` in theme `t` is `oklch(L, factor * chroma, hue)`, using the shade curve. When that colour falls outside
  sRGB, the generator **gamut-maps** it by lowering the chroma at constant L and hue (binary search, 0.0001 steps)
  until it fits.
- A `pin` replaces a computed shade with a fixed sRGB value, for one theme or both.
- The palettes are: neutral, primary, secondary, info, success, warning, error, commentary, ideation, source.

### `color` (roles)

Roles are grouped: `surface`, `text`, `border`, `accent`, `focus`, `status`, `selection`, `scrim`.

```json
"surface": {
  "raised": { "$type": "color", "$value": { "light": "{ramp.neutral.0}", "dark": "#1B1E24" } }
}
```

- `$value` is always `{ "light": X, "dark": X }`. Each `X` is either a hex string (`#RRGGBB` or `#RRGGBBAA`) or a
  reference in braces: `{ramp.<palette>.<shade>}`, or `{color.<group>.<role>}` for another role.
- Shade `"0"` means pure white and `"1000"` pure black, for every ramp.
- References resolve after gamut mapping and pins.
- Per-palette roles for component colours (D5) are generated, not written: for each palette `p` the generator emits
  `p.solid` (600), `p.solid-hover` (700), `p.text` (600 light, 700 dark: one step lighter so it reaches 4.5:1 on dark surfaces), `p.soft` (100) and `p.border` (500). The same
  shade name is used in both themes, because the shade curve already flips lightness in dark mode (dark 600 is
  lighter than dark 500).
- A role written in `color.palette.<p>.<name>` overrides the generated value. This is where audit Q5's fixed dark
  overrides go when a contrast check fails.

### Dimensions, durations, easings, shadows

- `{ "$type": "dimension", "$value": "34px" }`: pixels only (logical pixels).
- `{ "$type": "duration", "$value": "120ms" }`.
- `{ "$type": "cubicBezier", "$value": [0.2, 0, 0, 1] }`.
- `{ "$type": "shadow", "$value": { "offsetX": "0px", "offsetY": "8px", "blur": "24px", "spread": "0px", "color": { "light": "#00000024", "dark": "#0000008C" } } }`.
- `{ "$type": "fontFamily", "$value": ["Noto Sans", "sans-serif"] }`.
- `{ "$type": "typography", "$value": { "fontFamily": "{font.sans}", "fontSize": "14px", "lineHeight": "20px", "fontWeight": 400 } }`.

### `size.control`

Keys `xs`, `sm`, `md`, `lg`, `xl`, with values 22, 28, 34, 40, 46 px (audit Q9 and Q10). `size.breakpoint.phone` is
640 px (audit Q19).

### Contrast checks: `$extensions.rimelight.contrast`

```json
"contrast": {
  "pairs": [
    { "fg": "color.text.primary", "bg": "color.surface.base", "min": 4.5 },
    { "fg": "color.border.strong", "bg": "color.surface.raised", "min": 3.0 }
  ],
  "paletteChecks": true,
  "exempt": [
    { "role": "color.text.faint", "reason": "Decorative or disabled text only" }
  ]
}
```

- Every pair is checked in both themes with the WCAG 2 relative-luminance ratio. When the foreground has alpha, it is
  composited over the background first.
- With `paletteChecks: true`, the generator also checks for each palette: `text.on-accent` on `p.solid` (4.5),
  `p.text` on `surface.base` and `surface.raised` (4.5), `p.solid` on `surface.base` (3.0), and `p.text` on `p.soft`
  (4.5).
- A pair whose foreground is exempt is reported but does not fail the check.

## Output naming

- **CSS:** `--rl-<path joined by ->`, for example `--rl-color-surface-raised`, `--rl-ramp-primary-500`,
  `--rl-size-control-md`. Colours are written as `light-dark(<light>, <dark>)`. The generator also writes the
  compatibility aliases `--rl-<palette>-<shade>` that `preset.ts` uses today.
- **Slint:** one `export global Tokens`, plus `export enum ThemeChoice { light, dark, system }`.
  - `in-out property <ThemeChoice> theme`, an `out property <bool> dark` that follows `Palette.color-scheme` under
    `system`, and `in-out property <bool> reduced-motion`.
  - Property names are the path joined by `-` with the group dropped for colours: `surface-raised`, `text-muted`,
    `primary-solid`, `ramp-primary-500`.
  - Colours are written as `dark ? #… : #…`, and durations as `reduced-motion ? 0ms : 120ms`. Easings are **not** emitted to
    Slint: Slint cannot expose `easing` properties to Rust, and apps export `Tokens`. Slint components use the
    built-in curves by rule (`rules.md`, "Motion curves").
  - Zoom and text scale, as in Rimelight Space's `Tokens` global: `in-out property <int> zoom-percent: 100`,
    `out property <float> zoom-factor` (`zoom-percent / 100`), `in-out property <int> text-scale-percent: 100` and
    `out property <float> text-factor`. Every length token (`px`, including radii, shadow offset and blur, and type
    sizes and line heights) is written `Npx * zoom-factor`. `text-factor` is only declared here: the app's `Type` global
    reads it, so text sizes are multiplied by it outside `Tokens`.
  - Font families: Slint takes one family name, so a `fontFamily` is written as its first list entry (`"Noto Sans"`,
    `"JetBrains Mono"`). CSS keeps the full list (`"Noto Sans", sans-serif`).
  - Slint names that differ from the path. Where Space's `Tokens` already uses a clear role name, the Slint name is
    Space's, so the Space switch renames less: `button-*` and `tooltip-*` (the `component.` prefix is dropped),
    `rail-*` and `sidebar-*` (the `extension.brand.` prefix is dropped), `status-<tone>-text-on-surface`,
    `shadow-overlay` (the colour of `shadow.overlay`), `size-phone-breakpoint`, `panel-light-*`, and
    `type-<style>-family`, `-size`, `-weight`. The control and icon scales keep the design names
    (`size-control-md`, `icon-small`); `packages/design/space-rename-map.json` maps Space's names for those. The
    mapping is in `spaceName()` in `generate.ts`. Two tokens with the same Slint name fail the build. CSS names are not
    changed by any of this (`--rl-type-display-font-family` and so on).
- **Rust:** a `pub mod tokens` with `pub const` values (`Rgba { r, g, b, a }`, `f32` pixels, `u32` ms,
  `[f32; 4]` easings) and a `pub const ROLES: &[(&str, Rgba, Rgba)]` table (name, light, dark).

## Component spec

One JSON file per component in `spec/components/`, named by its canonical name (`Button.json`, `Modal.json`). It is
plain JSON, so `generate.ts` keeps its no-dependency rule. `scripts/seed-spec.ts` writes the first version of these
files from `packages/ui/src/meta/generated.ts` (web) and `components.yaml` (status, Slint props, notes). Each file
holds:

```jsonc
{
  "name": "Button",                  // PascalCase; web RLButton, Slint Button
  "category": "action",
  "platforms": { "web": "done", "slint": "done" },     // planned | in-progress | done | excluded
  "excluded": null,                  // or { "platform": "slint", "reason": "…" } (D2)
  "description": "…",
  "props": [
    { "name": "variant", "type": { "enum": ["solid", "outline", "soft", "subtle", "ghost", "link"] }, "default": "solid", "description": "…" },
    { "name": "color", "type": "palette", "default": "primary" },
    { "name": "size", "type": "size", "default": "md" },
    { "name": "label", "type": "string", "default": "" },
    { "name": "leadingIcon", "type": "icon", "default": "" },
    { "name": "loading", "type": "bool", "default": false },
    { "name": "href", "type": "string", "default": "" },
    { "name": "as", "type": "tag", "platforms": ["web"], "reason": "DOM tag; no meaning outside the DOM" }
  ],
  "model": [ ],                      // item structs (MenuItem, TableColumn …): fields, types, defaults
  "slots": [
    { "name": "leading", "description": "…" },
    { "name": "trigger", "context": { "open": "bool", "toggle": "callback()" } },
    { "name": "rows", "kind": "items", "part": "MenuItem" }
  ],
  "events": [ { "name": "click", "args": [] } ],
  "controlled": [ { "prop": "open", "event": "updateOpen", "default": false } ],
  "parts": ["ButtonLabel"],          // exported sub-components
  "theme": { "slots": [ … ], "base": { … }, "variants": { … }, "compoundVariants": [ … ], "defaultVariants": { … } },
  "keyboard": [ { "keys": "Enter Space", "action": "click" } ],
  "a11y": { "role": "button", "label": "label or ariaLabel" },
  "strings": ["close"]               // built-in texts, keys of the shared locale table
}
```

### Naming rules

| Concept            | Spec / web                       | Slint                                     |
| ------------------ | -------------------------------- | ----------------------------------------- |
| Component          | `Button` (file `RLButton`)       | `Button`                                  |
| Prop               | `leadingIcon`                    | `leading-icon`                            |
| Slot               | `leading` (web prop `leadingSlot`) | `slot leading;` (filled `leading << …`) |
| Default slot       | `children`                       | `@children`                               |
| Event              | `click` (web prop `onClick`)     | `callback click();`                       |
| Controlled value   | `open` + `onUpdateOpen` (one value; no `defaultX` props, 2026-12-10) | `in-out property <bool> open` + `callback update-open(bool)` |
| Enum value         | `"solid"`                        | `ButtonVariant.solid`                     |
| Part               | `RLMenuItem`                     | `MenuItem`                                |

The web's `onUpdate:x` pattern maps to one `in-out` property: the Slint caller binds it two-way (`<=>`). Every
controlled value is one value; the web `defaultX` props are removed (2026-12-10).

### Type mapping

| Spec type        | TypeScript                     | Slint                                                         |
| ---------------- | ------------------------------ | ------------------------------------------------------------- |
| `string`         | `string`                       | `string`                                                      |
| `bool`           | `boolean`                      | `bool`                                                        |
| `int` / `float`  | `number`                       | `int` / `float`                                               |
| `length`         | `number` (px)                  | `length`                                                      |
| `{ enum: […] }`  | string union                   | generated `enum` (`ButtonVariant`)                            |
| `palette`        | `"primary" \| … \| "neutral"`  | generated `enum Palette`                                      |
| `size`           | `"xs" \| … \| "xl"`            | generated `enum Size`                                         |
| `icon`           | `string` (icon name)           | `string`, resolved by `Icons.icon-for(name)`                  |
| `[Struct]`       | `Struct[]`                     | `[Struct]` model                                              |
| `[string]` (also `[int]`, `[float]`, `[bool]`) | `string[]` | `[string]` array (a model of values, e.g. the `value` of InputMenu or CheckboxGroup) |
| `date`/`time`    | ISO string                     | `string` (ISO), helpers in Rust                               |
| optional         | `undefined`                    | the spec default (Slint has no undefined); a three-way choice is an enum with `auto` |

### Defaults

Every prop has a default in the spec. "Unset" means "the default".

### Rules (owner decisions, 2026-12-10)

- **No aliases.** A spec has no `aliases` field. A renamed concept takes its new name and the old name is removed in the same change.
- **One controlled value.** `defaultX` props are removed. The controlled prop's `default` is its initial value.
- **Icons.** `icon` on Button means icon-only: it needs `tooltip` and no `label`. A labelled button uses `leadingIcon` or `trailingIcon`.
- **Accessible name.** `ariaLabel` is the one accessible-name prop.
- **Overlays.** `trigger` is a named slot and `open` is the controlled value. `@children` is the only content slot in the popup. Header, body and footer are exported parts (ModalHeader, ModalBody, ModalFooter). Menu rows come from an `items` model, with the DropdownMenuPanel and MenuItemRow parts for custom rows. Web region slots (headerSlot, footerSlot, bodySlot, actionsSlot) and `triggerLabel` are not part of the API.
- **Slint-pending props.** A prop that is on the web but not yet on Slint is kept in the spec with `"slint": "planned"` on the prop. It is not web-only (D2).
- **Checkbox.** `checked` is `unchecked`, `checked` or `indeterminate`.
- **Status.** Only RouteAnnouncer and ErrorBoundary are excluded. The mockups, chat set and marketing blocks are planned on Slint.

### Platform status and exclusion

- `platforms.web` and `platforms.slint` take one of `planned`, `in-progress`, `done`, `excluded`.
- `excluded` is `null`, or `{ "platform": "slint", "reason": "…" }` for a platform-only component (D2).
- The seed script never sets `excluded`; every seeded file has `null` until the owner review (Phase 1 step 4).

### Seeded files

Files written by `seed-spec.ts` add one field to the shape above, so reviewers can reconcile them with the sources:

- `seed`: `slintProps` (raw kebab-case Slint prop names from `components.yaml`) and `notes` (the full yaml notes).

Seeded props carry `tsType`, the raw TypeScript type from the meta extractor. A prop whose type is not an unambiguous
spec type is seeded as `"string"` and keeps its `tsType`; a prop with no meta default has `"default": null`. Both are
for review, not final values.
