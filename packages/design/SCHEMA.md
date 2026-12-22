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
  "space": { ... },       // dimension tokens; space.unit is the 0.25rem base of the numeric scale
  "radius": { ... },      // r4 r6 r8 control surface pill, plus the rounded-* names (references to them)
  "size": { ... },        // control heights per size, component sizes, breakpoint
  "icon": { ... },
  "font": { ... },        // fontFamily tokens
  "font-size": { ... },   // text-xs..text-9xl: typography composites (fontSize, lineHeight)
  "font-weight": { ... }, // thin..black (number)
  "leading": { ... },     // unitless line-height ratios (float)
  "tracking": { ... },    // letter-spacing in em
  "type": { ... },        // typography composites
  "motion": { ... },      // duration and cubicBezier tokens (durations, eases)
  "duration": { ... },    // numeric durations in ms: duration-75 .. duration-500
  "shadow": { ... },      // overlay (one layer) and the layered sm md lg xl 2xl inner
  "blur": { ... },        // backdrop-blur amounts
  "breakpoint": { ... },  // sm md lg xl 2xl (rem)
  "opacity": { ... },     // percent keys, float values
  "z-index": { ... },     // stacking integers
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

- `$value` is always `{ "light": X, "dark": X }`. Each `X` is one of: a hex string (`#RRGGBB` or `#RRGGBBAA`), a CSS
  `rgb(r g b / a)` string (channels 0 to 255, alpha a decimal from 0 to 1, such as `rgb(0 0 0 / 0.1)`), or a reference
  in braces: `{ramp.<palette>.<shade>}`, or `{color.<group>.<role>}` for another role.
- Alpha in `rgb()` is exact. CSS and `generated/tokens.json` write it as given (`rgb(0 0 0 / 0.1)`). Slint and Rust
  get the nearest 8-bit alpha (`round(a * 255)`, so 0.1 is `1A`). A hex colour keeps its 8-bit alpha everywhere, and
  its CSS and JSON text is unchanged.
- Shade `"0"` means pure white and `"1000"` pure black, for every ramp.
- References resolve after gamut mapping and pins.
- Per-palette roles for component colours (D5) are generated, not written: for each palette `p` the generator emits
  `p.solid` (600), `p.solid-hover` (700), `p.text` (600 light, 700 dark: one step lighter so it reaches 4.5:1 on dark surfaces), `p.soft` (100) and `p.border` (500). The same
  shade name is used in both themes, because the shade curve already flips lightness in dark mode (dark 600 is
  lighter than dark 500).
- A role written in `color.palette.<p>.<name>` overrides the generated value. This is where audit Q5's fixed dark
  overrides go when a contrast check fails.

### Dimensions, durations, easings, shadows

- `{ "$type": "dimension", "$value": "34px" }`: `px` or `rem`. CSS keeps the unit. Slint and Rust get pixels, with
  1rem = 16px (`ROOT_PX` in `generate.ts`). Use `rem` where the web scales text or spacing with the browser's root size
  (UnoCSS's own values are rem).
- A dimension (or shadow, or any same-type token) can be a reference: `{ "$type": "dimension", "$value": "{radius.r4}" }`.
  The generator resolves it to the named token's value, so the value is never written twice. The reference must name a
  token of the same type.
- `{ "$type": "duration", "$value": "120ms" }`.
- `{ "$type": "cubicBezier", "$value": [0.2, 0, 0, 1] }`.
- `{ "$type": "float", "$value": 1.25 }`: a unitless decimal (line-height ratios, opacity 0 to 1). CSS keeps the number;
  Slint and Rust get a `float` / `f32`.
- `{ "$type": "em", "$value": "0.025em" }`: letter-spacing. CSS keeps `em`; Slint and Rust get the em multiplier.
- `{ "$type": "number", "$value": 700 }`: an integer (font weight, z-index).
- `{ "$type": "shadow", "$value": { "offsetX": "0px", "offsetY": "8px", "blur": "24px", "spread": "0px", "color": { "light": "#00000024", "dark": "#0000008C" } } }`.
  A shadow may instead be a **list of layers**, each with the same fields and an optional `"inset": true`. CSS writes
  them as one comma-separated custom property. Slint and Rust do not get layered shadows (no shadow type there yet).
  Shadow colours use the `rgb(r g b / a)` form, so the alpha is exact: the layered shadows `sm`, `md`, `lg`, `xl` use
  `rgb(0 0 0 / 0.1)`, `2xl` uses `0.25` and `inner` uses `0.05`, the values UnoCSS writes. `overlay` keeps its hex
  values.
- `{ "$type": "fontFamily", "$value": ["Noto Sans", "sans-serif"] }`.
- `{ "$type": "typography", "$value": { "fontFamily": "{font.sans}", "fontSize": "14px", "lineHeight": "20px", "fontWeight": 400 } }`.
  A typography `lineHeight` may be a unitless number (`1`), which is a float; `fontFamily` is optional.

### `size.control`

Keys `xs`, `sm`, `md`, `lg`, `xl`, with values 22, 28, 34, 40, 46 px (audit Q9 and Q10). `size.breakpoint.phone` is a
reference to `breakpoint.sm` (40rem, 640 px at the 16px root; audit Q19). `breakpoint.sm` is the source value.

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
    sizes and line heights) is written `Npx * zoom-factor`; a `rem` token is written in pixels (rem times 16).
    Unitless ratios (line heights, opacity) and em multipliers (tracking) are `float`. Layered shadows are not emitted.
    `text-factor` is only declared here: the app's `Type` global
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
plain JSON, so `generate.ts` keeps its no-dependency rule. The first version of these files was seeded once from the web
meta and the old catalogue; the spec files are now the source of truth and are edited by hand. Each file
holds:

```jsonc
{
  "name": "Button",                  // PascalCase; web RLButton, Slint Button
  "category": "action",
  "platforms": { "web": true, "slint": true },     // done on the platform, or not (no other state)
  "excluded": null,                  // or { "platform": "slint", "reason": "…" } (D2)
  "files": {                         // what exists, per platform, as paths in that platform's repository
    "web": ["packages/ui/src/components/button/RLButton.tsx", "packages/ui/src/components/button/button.types.ts"],
    "slint": ["packages/ui/rimelight_ui/ui/components/button.slint"]   // null for a platform the component is excluded from
  },
  "story": "components/button",      // the component's story (spec/stories/button.json)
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
  "a11y": { "role": "button", "label": "label or ariaLabel" },
  "keyboard": [ { "keys": "Enter Space", "action": "click" } ],
  "strings": ["close"],              // built-in texts, keys of the shared locale table
  "theme": { "slots": [ … ], "base": { … }, "variants": { … }, "compoundVariants": [ … ], "defaultVariants": { … } }
}
```

### Key order

The keys of every file are in one order, and `generate.ts` fails when a file is out of order or has an unknown key:
`name`, `category`, `aliases`, `platforms`, `excluded`, `files`, `story`, `description`, `guidance`, `generics`, `types`,
`props`, `model`, `slots`, `events`, `controlled`, `parts`, `partProps`, `a11y`, `keyboard`, `strings`, `theme`, `seed`.
The same order is used wherever the parts of a component are listed: the coverage table, the API pages, the generated
`api.json` and `docs.json`, and a component page (description, Story, Props, Slots, Events, Controlled, Parts, Usage,
Theme).

### Sections: present, missing, none by design

`props`, `slots`, `events`, `controlled`, `parts` and `theme` have three states, and the Coverage table draws them as
a check, a cross or a blank cell:

| In the spec file                                   | Meaning         | Cell  |
| -------------------------------------------------- | --------------- | ----- |
| a non-empty list (`theme`: an object with `slots`) | present         | check |
| the key is missing                                 | not written yet | cross |
| `null` (`"parts": null`)                           | none, by design | blank |

An empty list (`[]`, or a `theme` with no `slots`) is a generator error, so "not written yet" and "none" cannot be
confused. `null` is written only when the component really has none of that section. Usage is generated: a story's code,
or the snippets built from the props when the story has no code yet; its cell is a check when there is a snippet.

### Files and story claims

`files` and `story` are what the spec says exists; the tests of each repository check the claim.

- `files.web` lists the component file and its types file (`packages/ui/src/components/<kebab>/RL<Name>.tsx` and
  `<kebab>.types.ts`), relative to the web repository. The web test (`scripts/spec-claims.test.ts`) fails when a path does
  not exist.
- `files.slint` lists the Slint file that exports the component, relative to the native repository (usually
  `packages/ui/rimelight_ui/ui/components/<kebab>.slint`). The native test (`tests/catalogue.rs`,
  `spec_claims_exist_on_slint`) fails when a path does not exist. A file may be a stub (an empty component).
- A platform the component is excluded from has `null` there, and its Route, File and Story cells are blank.
- `story` is `components/<kebab name>`, and `spec/stories/<kebab name>.json` exists with that id. A story may be blank (one
  default variant with an empty layout). `generate.ts` fails when the claim and the story file disagree.
- `generate.ts` does not read the other repository: it only checks that a claim is well formed.
- A missing `files` or `story` key is a claim not written yet: its cells are crosses.

### Naming rules

| Concept          | Spec / web                                                           | Slint                                                        |
| ---------------- | -------------------------------------------------------------------- | ------------------------------------------------------------ |
| Component        | `Button` (file `RLButton`)                                           | `Button`                                                     |
| Prop             | `leadingIcon`                                                        | `leading-icon`                                               |
| Slot             | `leading` (web prop `leadingSlot`)                                   | `slot leading;` (filled `leading << …`)                      |
| Default slot     | `children`                                                           | `@children`                                                  |
| Event            | `click` (web prop `onClick`)                                         | `callback click();`                                          |
| Function prop    | `prevPage={(date) => date}` (type `"callback"`)                      | `callback prev-page(string) -> string;` + `has-prev-page`    |
| Controlled value | `open` + `onUpdateOpen` (one value; no `defaultX` props, 2026-12-10) | `in-out property <bool> open` + `callback update-open(bool)` |
| Enum value       | `"solid"`                                                            | `ButtonVariant.solid`                                        |
| Part             | `RLMenuItem`                                                         | `MenuItem`                                                   |

The web's `onUpdate:x` pattern maps to one `in-out` property: the Slint caller binds it two-way (`<=>`). Every
controlled value is one value; the web `defaultX` props are removed (2026-12-10).

### Type mapping

| Spec type                                      | TypeScript                    | Slint                                                                                                |
| ---------------------------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------- |
| `string`                                       | `string`                      | `string`                                                                                             |
| `bool`                                         | `boolean`                     | `bool`                                                                                               |
| `int` / `float`                                | `number`                      | `int` / `float`                                                                                      |
| `length`                                       | `number` (px)                 | `length`                                                                                             |
| `{ enum: […] }`                                | string union                  | generated `enum` (`ButtonVariant`)                                                                   |
| `palette`                                      | `"primary" \| … \| "neutral"` | generated `enum Palette`                                                                             |
| `size`                                         | `"xs" \| … \| "xl"`           | generated `enum Size`                                                                                |
| `icon`                                         | `string` (icon name)          | `string`, resolved by `Icons.icon-for(name)`                                                         |
| `image`                                        | `string` (URL)                | `image` (a loaded image; the platform note is on the prop: a URL on web, an `image` on Slint)        |
| `[Struct]`                                     | `Struct[]`                    | `[Struct]` model                                                                                     |
| `[string]` (also `[int]`, `[float]`, `[bool]`) | `string[]`                    | `[string]` array (a model of values, e.g. the `value` of InputMenu or CheckboxGroup)                 |
| `color`                                        | `string` (CSS colour)         | `color`; empty on the web is transparent on Slint (a prop that means "no override" uses transparent) |
| `date`/`time`                                  | ISO string                    | `string` (ISO), helpers in Rust                                                                      |
| optional                                       | `undefined`                   | the spec default (Slint has no undefined); a three-way choice is an enum with `auto`                 |

Slint `UiPalette` is the ten palettes plus `none`, the last member (so the palette ordinals do not move). `none` means no
palette colour: it resolves to transparent (Rust `palette_choice` finds no palette for it, so the tone is transparent).
A component with a `palette` prop treats `none` as no fill, ring or text colour. The web palette type has no `none`; an
unset web palette is `undefined`. Slint has no struct defaults, so a Slint row that means "no palette" writes
`UiPalette.none` (MenuItem `mark` is the first case: unset on Slint is `none`).

#### Type language beyond the scalars (2026-12-11)

| Spec type                        | TypeScript (web)                                 | Slint                                                                                      |
| -------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| `"ui"`                           | `import("../../types").ThemeUI` (slot overrides) | `<Name>Ui` struct in `structs.slint`, one `string` per theme slot (see "Slint `ui` shape") |
| `"class"`                        | `import("../../types").ClassValue`               | `string` (one utility class string)                                                        |
| `"null"`                         | `null`                                           | `string` when it appears in a union                                                        |
| `"Event"`                        | `Event`                                          | no field (callbacks are web-only)                                                          |
| `{ "union": [A, B, …] }`         | `A                                               | B                                                                                          | …`                                    | `string`, for any union (a numeric member is written as text) |
| `{ "fn": [{ "name", "type" }] }` | `(name: T, …) => void`                           | no field: a callback in a model is web-only                                                |
| `{ "list": <name or string> }`   | `<type>[]`                                       | `[<name>]`; any other element type is a generator error for a model field                  |
| `{ "props": "Button" }`          | `import("../button/button.types").ButtonProps`   | no field: props types have no Slint struct                                                 |
| a name from a spec `types` entry | `export type Name = "a"                          | "b"`                                                                                       | `export enum Name` (in `enums.slint`) |

Rules that go with these types:

- **Named enums.** A component may declare `"types": [{ "name": "ThemePreference", "enum": ["light", "dark", "system"] }]`. The
  name is a type anywhere in the spec. It is owned by the component that declares it (one owner per name, like models).
- **Generics.** A component may declare `"generics": [{ "name": "T", "default": "string", "description" }]`. The web props type takes the parameter (`CarouselProps<T = string>`) and a prop or slot context may use `T` (`{ "list": "T" }`, `"item": "T"`). Slint has no generics: `T` is its `default` type there.
- **Models are owned once.** A model (`"model"`) is defined by one component. Another component uses it by name: on the web
  the generator writes an inline `import("../<owner>/<owner>.types").<Name>`, so no import line is needed. Slint has one
  `structs.slint` for all models.
- **Parity and exemptions.** An entry (prop, slot, event or model field) with a single platform in `platforms` is a parity
  gap, and the generator reports it and exits 1. It is allowed only when the other platform can never have it: then it
  carries `reason` and `"exempt"`: `dom` (HTML tags, classes, styles, attributes, portals), `readout` (state Slint
  callers read from the element, having no element refs) or `window` (native popup and window plumbing). "Not done yet" is
  never a reason.
- **Field form.** A model field is `[name, type, default, description]` or an object
  `{ "name", "type", "description", "default", "required", "platforms" }`. `required: true` drops the `?`. An optional web
  field also takes `| undefined`, as the hand-written model types did (exactOptionalPropertyTypes). A field with a fifth
  array element, or `"platforms"` without `slint`, is web-only.
- **Off Slint, always.** A web-only field, a callback (`fn`), a `ui` object, a props type, and a field that refers back to its
  own model (Slint structs cannot recurse; the Slint component flattens the tree, as for `TreeItem.children`) have no Slint field.
- **Controlled pairs.** A controlled value is one prop plus its `updateX` event: `value` + `onUpdateValue`, `open` +
  `onUpdateOpen` (2026-12-10). `defaultX` props do not exist on the web; the controlled prop's `default` is the initial value.
- **Avatar objects.** An avatar is the Avatar component's props type: `{ "union": ["string", { "props": "Avatar" }] }`.
- **Images.** `image` is the type of a picture URL (Avatar `src`, AvatarItem `src`, Badge `avatar`). On the web it is a URL string. On Slint it is an `image` value that the app loads (Slint cannot take a runtime URL as markup), so the story generator writes `@image-url("")` only for the empty value and fails on a non-empty image in markup.
- **Slint `ui` shape.** A component whose spec has a `theme` and a `ui` prop on Slint (no `platforms` on the prop, or Slint listed) gets a `<Name>Ui` struct in `structs.slint`: one `string` field per theme slot, named after the slot in kebab case (`SkeletonUi` has `root`, `container`, `content`, `overlay`, `shimmer`, `highlight`; `ButtonUi` has `leading-icon`). The generator fails on a `ui` prop on Slint with no theme. `class` is a `string` on Slint. Both are on every component's spec, on both platforms.
- **Web-only slots.** A slot takes `platforms` and `reason` like a prop. A plain slot is never written to Slint, so the field records that it is web-only. A slot with a `context` is a Slint context struct (for example `TooltipTriggerContext`, with `focused` and `hovered`).

### Defaults

Every prop has a default in the spec. "Unset" means "the default".

### Rules (owner decisions, 2026-12-10)

- **No aliases.** A spec has no `aliases` field. A renamed concept takes its new name and the old name is removed in the same change.
- **One controlled value.** `defaultX` props are removed. The controlled prop's `default` is its initial value.
- **Icons.** `icon` on Button means icon-only: it needs `tooltip` and no `label`. A labelled button uses `leadingIcon` or `trailingIcon`.
- **Accessible name.** `ariaLabel` is the one accessible-name prop.
- **Overlays.** `trigger` is a named slot and `open` is the controlled value. `@children` is the only content slot in the popup. Header, body and footer are exported parts (ModalHeader, ModalBody, ModalFooter). Menu rows come from an `items` model, with the DropdownMenuPanel and MenuItemRow parts for custom rows. Web region slots (headerSlot, footerSlot, bodySlot, actionsSlot) and `triggerLabel` are not part of the API.
- **Slint-pending props.** A prop that is on the web but not yet on Slint is kept in the spec with `"slint": false` on the prop. It is not web-only (D2).
- **Open keys.** A string prop whose values are keys of a user-configured map is marked `"open": true` with a `"reason"`, e.g. Logo's `variant` (keys of the `logos` map). It is typed `string`, its doc gets an `Open key:` line, and the theme-variant conformance check (rule 2) skips it. Only a `string` prop may be open; the generator skips a component with an open prop that is not a string or has no reason.
- **Checkbox.** `checked` is `unchecked`, `checked` or `indeterminate`.
- **Status.** Only RouteAnnouncer and ErrorBoundary (and Icon, on Slint) are excluded. Everything else in the spec is a component that exists; it is either done on a platform or it is not.

### Platform status and exclusion

- `platforms.web` and `platforms.slint` are booleans: `true` when the component is done on that platform, `false` when it is not. There are no other states. A component being in the spec means it is wanted; not done means it is in progress. A platform an excluded component does not have is `false`.
- `excluded` is `null`, or `{ "platform": "slint", "reason": "…" }` for a platform-only component (D2).
- The seed script never sets `excluded`; every seeded file has `null` until the owner review (Phase 1 step 4).

### Seeded files

Files written by `seed-spec.ts` add one field to the shape above, so reviewers can reconcile them with the sources:

- `seed`: `slintProps` (raw kebab-case Slint prop names from `components.yaml`) and `notes` (the full yaml notes).

Seeded props carry `tsType`, the raw TypeScript type from the meta extractor. A prop whose type is not an unambiguous
spec type is seeded as `"string"` and keeps its `tsType`; a prop with no meta default has `"default": null`. Both are
for review, not final values.

## Utility language: `spec/utilities.json`

`spec/utilities.json` is the source for the `ui` and `class` utility strings (README 4.3). It is hand-edited. The
values it names come from `tokens.json`; `generate.ts --check` validates it and fails on any error (see below). The web
resolver reads it through `packages/ui/src/utilities.generated.ts` (generated by `packages/ui/scripts/generate-spec.ts`); the Slint `Ui` runtime does not read it yet. A utility is **shared** when it means the same on both
platforms. A **web-only** utility is allowed in theme strings, ignored by the Slint resolver, and linted in app
`ui`/`class` strings.

```jsonc
{
  "version": 1,
  "states": [ { "name": "checked", "uiState": "checked", "web": [":checked"], "attribute": "data-checked" } ],
  "modifiers": [ { "name": "dark", "kind": "theme", "platform": "shared" } ],
  "structure": [ { "id": "no-descendant-selectors", "rule": "..." } ],
  "scales": { "spacing": { "keys": { "4": "space.4", "px": 1 } }, "colour": { ... } },
  "arbitrary": { "length": { ... }, "colour": { ... } },
  "groups": { "padding-x": { "css": "padding-left, padding-right" } },
  "overrides": { "padding": ["padding-x", "padding-y"] },
  "families": [ { "id": "spacing", "platform": "shared", "patterns": [ ... ] } ],
  "unresolved": [ { "family": "colour", "names": ["bg-card"], "kind": "role", "note": "..." } ],
  "measurement": { "specs": 181, "themes": 145, "date": "2026-12-10", "tokens": 7373, "shared": 4367, "webOnly": 813, "arbitrary": 544, "unresolved": 1640 }
}
```

- **States** (`states`): the closed named vocabulary. Each state names its Slint `uiState` field (`uiStateAdd` marks the
  fields not yet in the README 4.3 struct) and its web encoding. Section "States" below defines them.
- **Modifiers** (`modifiers`): the shared non-state set is `dark sm md lg xl motion-reduce !` and `group-<state>` (any
  name in `states`). `!` is a suffix (`hidden!`), as `presetWind4` writes it; the prefix form is not accepted. The
  web-only set is `after before placeholder backdrop first-of-type last-of-type motion-safe max-<viewport>
  aria-<other> has-* not-* peer-* group/<name> [&...] [prop:value] data-[other]`. Each is rewritten by the structure rules
  below and is flagged until its component is converted.
- **Families and patterns** (`families`): each family has a `platform` (`shared` or `web`). A pattern (or a family
  without its own `platform`) takes one of four forms:
  - `prefix` + `values`: `prefix-<key>` for each key of the named scale (`p` + `spacing` gives `p-4`).
    `negative: true` also accepts `-prefix-<key>`.
  - `prefix` + `kind: "colour"`: colour names for that prefix (below).
  - `keyword` or `utility`: one exact name (`truncate`, `bg-tone`).
  - `match`: a regular expression, used for web-only families.
    Every pattern names a `group`. `generate.ts --check` rejects a duplicate pattern, an unknown group, and a concrete
    shared name claimed by two groups.
- **Scales** (`scales`): a scale maps each key to a token path (`space.4`, `radius.r6`, `type.body`, `motion.fast`,
  `size.control.md`), or to a literal (`scale`, `rotate`, `border` widths, where no token exists). A literal is not
  checked against tokens. Every type composite's `fontWeight` must be a `font-weight` token. `colour` lists:
  - `roles`: role name to colour token (`ink` -> `color.text.primary`, `surface-raised` -> `color.surface.raised`).
    Role names are the `rl-color` role keys in `preset.ts` (`text.primary` is `ink`; `accent.default` is `accent`).
  - `intents`: `default`, `muted`, `elevated`, `accented`, `dimmed` map each slot (`text`, `bg`, `border`, `ring`) to a
    role. `toned`, `highlighted` and `inverted` have no role and are listed as unresolved.
  - `palettes` (ramp tokens), `shades` (`50` to `950`), `paletteRoles` (generated `p.solid`, `p.solid-hover`,
    `p.text`, `p.soft`, `p.border`), and `keywords` (`transparent`, `current`).
  - A bare palette name (`bg-primary`) is shade 500, as in `preset.ts`. `/NN` is alpha as an integer percent.
- **Tone** (`families` id `tone`): the `color` prop's palette. These utilities replace the five CSS variables that the
  `rl-color-<c>` rule set in `preset.ts`:

  | Old variable    | Utility         | Shade |
  | --------------- | --------------- | ----- |
  | `--rl-bg`       | `bg-tone`       | 500   |
  | `--rl-bg-hover` | `bg-tone-hover` | 600   |
  | `--rl-text`     | `text-tone`     | 600   |
  | `--rl-border`   | `border-tone`   | 500   |
  | `--rl-ring`     | `ring-tone`     | 500   |

  `outline-tone` (500) is new. Each takes `/alpha`. The other `--rl-*` variables (geometry set from JS) stay web-only.

- **States** (`states`, 2026-12-10). One closed vocabulary for every state a shared theme reads. A state is one name with
  three forms, all generated from this table by `packages/ui/src/preset.ts` (`UI_STATES` in `utilities.generated.ts`):
  - `name:` is the variant (`checked:bg-ink`). `group-<name>:` reads the same state of the component's root (see below).
    Chains work in either order (`hover:unselected:bg-ink`, `unselected:hover:bg-ink`).
  - The web selector is `:is(<web selectors>, [data-<name>])`: the native pseudo-class (`web`, when one exists) and the
    boolean attribute the component sets (`attribute`). A state with only one of the two has just that one.
  - A complement (`complementOf`) is `:not(<selector of the named state>)`. It has no attribute and the component sets
    nothing for it (`unselected`, `closed`, `inactive`).
  - Each state names its Slint `uiState` field. `uiStateAdd` marks the fields not in the README 4.3 struct yet.

  | Group                   | States                                                                                                                                                                                                                           |
  | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Interaction             | `hover` `active` (pressed) `focus` `focus-visible` `focus-within` `disabled` (also `aria-disabled`) `invalid` (`aria-invalid`) `selected` (`aria-selected`) `unselected` `highlighted` `dragging` `danger` `icon-only` `loading` |
  | Value                   | `checked` `unchecked` `indeterminate` `open` `closed` `expanded` (`aria-expanded`) `collapsed` `visible` `active-item` `inactive` `current` (`aria-current`) `completed` `today` `outside-month` `unavailable` `selectable`      |
  | Drop and drag           | `drop-top` `drop-bottom` `drop-left` `drop-right` `intersecting` `transitioning` `cross` `edge-start` `edge-end`                                                                                                                 |
  | Orientation             | `vertical` `horizontal`                                                                                                                                                                                                          |
  | Position (set on child) | `first` (`:first-child`) `middle` `last` (`:last-child`) `grouped` `even` (`data-even` only)                                                                                                                                     |
  | Environment             | `rtl` (`:dir(rtl)`) `empty` (`:empty`)                                                                                                                                                                                           |

  An attribute, where the state has one, is `data-<name>`. A component emits the boolean attribute for each state it
  owns; it does not emit the complement. A native pseudo-class is read by the browser, so the component emits nothing for `hover`
  (exception: a part the pointer cannot reach, such as the Slider thumb with pointer-events none, gets `data-hover` mirrored from its control's hover), and nothing for
  `focus`, `focus-within`, `active`, `rtl` and `empty`. `focus-visible` has a boolean attribute (`data-focus-visible`) because the focused element is often a sibling input (radio, slider, switch, checkbox): the part that is styled carries it.

- **Structure rules** (`structure`). These keep a shared theme a list of classes on named parts:
  1. **No descendant selectors.** `[&...]` (`[&>*]`, `[&_svg]`, `[&:not(:first-child)]`, `[&_[data-slot=x]]`) is not allowed
     in a shared theme. A styled descendant is a theme **slot** the component renders as a real element with
     `data-slot`. A `data-slot` descendant selector is the slot key itself (`[&_[data-slot=item-text]]:` is slot
     `item-text`).
  2. **Pseudo-elements are slots.** `after:` and `before:` content becomes a slot the component renders (`indicator`,
     `line`, `grip`). `backdrop:` is a `backdrop` slot. Native marker, scrollbar and spin-button pseudo-elements are
     slots too (`marker`, `scrollbar`, `spin`), or a component prop; a theme never styles them.
  3. **Placeholder** is the theme slot `placeholder` of an input. The web applies it as `::placeholder`. It is not a
     state.
  4. **Child position is a state set by the parent.** The parent sets `first`, `middle`, `last`, `grouped` or `even` on each
     child (`first` and `last` also match the DOM, so a DOM-ordered list needs no attribute). `even` has no native form: `:nth-child(even)` would also count group and expanded rows and match every cell, so the parent sets `data-even` on the rows it stripes only. `first-of-type` and
     `last-of-type` become `first` and `last`.
  5. **`group-<state>` reads the root.** The component's root carries the class `group`; `group-<state>:x` styles a slot
     by the root's state. A named group (`group/<name>`) is not needed: a part that cares about its own state carries the
     state itself (`hover:` on the handle, not `group-hover/handle:`).
  6. **`peer-<state>` and `has-<state>` are the part's own state.** The control's state is emitted on the label, track or
     other part that is styled, and that part uses `<state>:`. `has-[>a:focus-visible]` becomes the link slot's own
     `focus-visible:`.
  7. **`not-<state>` is not a state.** It is written as the base class with the positive state as an override
     (`not-last:border-e-1` is `border-e-1 last:border-e-0`), or as the explicit complement (`unselected`, `unchecked`).
     `not-has-disabled:` on a root is the base class with `disabled:` overriding it.
  8. **Viewports are min-width.** `max-lg:x` is the base class with `lg:` as the override. `motion-safe:x` is the base
     class with `motion-reduce:` as the override.
  9. **Values are not states.** A data attribute with a value (`data-color`, `data-size`, `data-variant`, `data-depth`,
     `data-orientation`) is a theme variant chosen from the component's prop, not a state. `data-[state=open]` is
     `open:`: the old `data-state` enums are split into one boolean per state.

- **Merge** (`groups` and `overrides`): every pattern sets a `group` (the CSS it writes; `groups.<id>.css`). Two
  utilities conflict when their keys match. The key is the modifier chain, then `!` if important, then the group. Within a
  key, a later utility removes an earlier one. The `overrides` table adds the rule that a later group removes earlier
  utilities of the groups it lists: `p` (padding) removes `px` and `py` earlier in the string, and `rounded` removes
  `rounded-t`, `rounded-tl` and the rest. A group always conflicts with itself. `sr-only` removes `display` and
  `visibility`. `text-<style>` (type style) removes earlier size, leading, weight and family; a later font utility does
  not remove the style, so the composite is expanded first. The web merge is this table, not tailwind-merge. The rule
  is implemented by `packages/ui/src/merge.ts`, which `cx` and the theme resolver call.
- **Arbitrary values** (`arbitrary`): `[<n>px]` and `[<n>%]` are shared; `rem`, `em`, `vh`, `vw` are web-only. Colours
  are shared as hex (`#RGB`, `#RGBA`, `#RRGGBB`, `#RRGGBBAA`) with `/NN` alpha; `rgb()`, `oklch()`, `hsl()` and
  `var(...)` are web-only. `[&...]` selectors and `[prop:value]` properties are web-only.
- **Unresolved** (`unresolved`): every name used by a theme or rimelight.com that has no token, role, intent, palette
  shade or literal. Entries are not aliases and are not added to the scales. An entry is either a named item from the
  brief (`on-scrim`, `card`, `surface`, `danger`, `grand-tale-*`, `neutral-850`, Tailwind palettes, legacy `toned`,
  `highlighted`, `inverted`) with a note, or a measured group (`family: "measured"`) from the spec themes. The check
  verifies that the named colour-role entries still do not resolve. Measurements are a snapshot in `measurement`.
  Changing a token or scale means re-running the measurement and updating `unresolved`.

### Scale tokens (2026-12-10)

These scales were missing from the tokens, so the web read them from UnoCSS's defaults. They now live in `tokens.json`
with the values UnoCSS uses (`generated/tokens.json` feeds `preset.ts`):

- **Spacing:** `space.unit` (0.25rem, the UnoCSS base unit) and numeric keys `space.0-5` ... `space.96`. A dot in a key
  is written `-` (`space.7-5` is 7.5). Named spacing (`md`, `sm`, `xs`, `2xl`, ...) has no token yet.
- **Radius:** `radius.r4` (0.25rem), `r6` (0.375rem), `r8` (0.5rem) and `radius.xs`, `xl`, `2xl`, `3xl`, in rem. References:
  `sm` = `r4`, `md` = `r6`, `lg` = `r8`, `full` = `pill`, `default` (bare `rounded`) = `sm`.
- **Font size:** `font-size.xs` .. `font-size.9xl` (typography composites; line height is a px value or a unitless ratio).
- **Font weight:** `font-weight.thin` .. `font-weight.black`. **Leading:** `leading.none` .. `leading.loose` (float).
  **Tracking:** `tracking.tighter` .. `tracking.widest` (em).
- **Shadow:** `shadow.sm`, `md`, `lg`, `xl`, `2xl`, `inner` (layers), `default` (= `sm`). `shadow.overlay` is the modal shadow.
- **Blur:** `blur.xs` .. `blur.3xl`, `default` (= `sm`). **Breakpoints:** `breakpoint.sm` .. `breakpoint.2xl` (40rem to
  96rem). `breakpoint.sm` is the source for `size.breakpoint.phone`, which references it: one value, 40rem.
- **Durations:** `duration.75`, `150`, `200`, `300`, `500` (ms). **Easings:** `motion.ease-linear`, `ease-in`, `ease-out`,
  `ease-in-out`. **Opacity:** `opacity.0` .. `opacity.100` (float). **Z-index:** `z-index.0` .. `z-index.50` (integer).

Known differences from UnoCSS (checked against `@unocss/preset-wind4` 66.13.0, root 16px): `ease-linear` is
`cubic-bezier(0, 0, 1, 1)` (the same curve, spelled out); `rounded-full` stays UnoCSS's `calc(infinity * 1px)`, so
`radius.full` is not used by the web. Radii `sm`, `md`, `lg` (rem) and the shadow alphas now match UnoCSS exactly.

### Changes of 2026-12-10

- **State vocabulary and structure rules.** The web-only state modifiers are replaced by one closed vocabulary (`states` in `spec/utilities.json`, "States" above). `aria-disabled` is `disabled`, `aria-selected` is `selected`, `data-[state=x]` is the boolean state `x`, `first-of-type`/`last-of-type` are `first`/`last`, `rtl` and `empty` are states, `motion-safe` and `max-<viewport>` are rewritten as base plus override. Descendant selectors (`[&...]`) and pseudo-elements become theme slots ("Structure rules"). The variants are generated in `packages/ui/src/preset.ts` from `UI_STATES`. The conversion of the components is a later step; until then their web-only uses are flagged.
- **Component conversion (first 22).** Accordion, AspectRatio, Badge, Banner, Button, Carousel, Checkbox, CheckboxGroup, Collapsible, ColorField, Compare, ContextMenu, DashboardPanel, DashboardResizeHandle, DashboardSearch, DashboardSidebar, DropdownMenu, Error, Grid, Header, HoverCard and Image use the shared states. The parts that own a state emit the boolean attribute (`data-open`, `data-checked`, `data-active-item`, `data-first`, `data-even`, ...). Their `data-state` enums are gone. Slots added: `media`, `grip`, `indicator`, `summary`, `code`, `cell`, `backdrop`, `itemTone`, `placeholder`. The `placeholder` slot is written into the input slot as `placeholder:` by `generate-spec.ts`. `FieldGroup` sets `data-first`, `data-middle`, `data-last` and `data-grouped` on its items. Runtime values still come from CSS variables (`--rl-carousel-*`, `--rl-compare-clip`, `--rl-swatch`) and are web-only arbitrary properties until a shared form exists.
- **Component conversion (27 more).** Input, InputMenu, InputNumber, InputTags, Label, Logo, Modal, NavigationMenu, PackageManagers, RadioGroup, ScrollArea, ScrollToTop, Search, Sidebar, Skeleton, Slideover, Slider, Splitter, Stepper, Switch, TableOfContents, Tabs, Textarea, Timeline, Toast, Tooltip and Tree use the shared states and slots; ContextMenu drops its unread `data-state`. The web-only structure modifiers are gone from all 146 themes. Decisions: `focus-visible` has `data-focus-visible` (see States). `placeholder` is written into `input` or `textarea`. `Label` takes `disabled` and sets `data-disabled`. Slots added: `indicatorLine` (Tabs underline, was `after:`), `line`-style children are real elements. `Skeleton` `measure` is `content` (`group-loading:invisible`), and `data-skeleton-ignore` content is kept visible by the component stylesheet. `ScrollArea` hides the native scrollbar with the component stylesheet, not the theme. `InputNumber` is `type=text` with `inputMode=decimal`, so no native spin buttons exist to style. `TableOfContents` depth is the `depth` variant. `Splitter` edge targets are `data-edge-start` and `data-edge-end`.
- **Theme blocks are the source of the web themes.** `packages/ui/src/themes.generated.ts` is generated from each spec's `theme` block; the `*.theme.ts` files are gone (Drawer, Password and Steps have no spec file yet and keep theirs).
- **Merge groups fixed.** Insets are per side (`top`, `right`, `bottom`, `left`, `start`, `end`, `inset-x`, `inset-y`, `inset`). `border-collapse` and `border-spacing` are separate groups. `size` sets both axes and a later `width` or `height` no longer removes it. `animate-*`, `fade-*`, `slide-*` and `zoom-*` are separate groups, so they compose.

- **Radius in rem.** `radius.r4`, `r6` and `r8` are `0.25rem`, `0.375rem` and `0.5rem`, so `sm`, `md`, `lg` and `default`
  scale with the browser's root font size, as UnoCSS's do. CSS keeps the rem. Slint and Rust get the pixel value at the
  16px root (`4px`, `6px`, `8px`), as before. The only consumers were the generated outputs and UnoCSS, which takes the
  value as it is; nothing in `packages/ui` depends on the px form. `radius.control` and `radius.surface` stay `6px`
  (not in this change).
- **Colour alpha as a float.** A colour side may be `rgb(r g b / a)` with a decimal alpha (see `color`). Used for the
  layered shadows, so `shadow.sm` through `inner` match UnoCSS's alpha exactly. The contrast check composites with the
  exact alpha.
- **One breakpoint value.** `breakpoint.sm` (40rem) is the source. `size.breakpoint.phone` references it, so the value is
  written once. CSS `--rl-size-breakpoint-phone` is now `40rem`; Slint and Rust still get 640 px.

`node generate.ts --check` validates the file and prints `utilities: <families> families, <patterns> patterns,
<groups> groups, modifiers <n> shared / <n> web-only, <n> unresolved names`. It fails when the file does not parse, a
token path or palette does not exist in `tokens.json`, a role is not a colour token, an intent names an unknown role
or slot, a type composite uses a weight that is not a font-weight token, a pattern is duplicated or names an unknown group or scale, a concrete
shared name is claimed by two groups, an `overrides` entry names an unknown group, or an unresolved colour name
resolves to a known role.

## App config

The app config is one JSON shape, read by the web from the Vite plugin options (`ui({ ... })`) and by Slint from
`rimelight_ui_kit::ui::configure`:

```json
{
  "ui": { "<component>": { "<slot>": "<utility classes>" } },
  "icons": { "<alias>": "set:name" },
  "colors": { "<palette>": { "...": "..." } }
}
```

- `ui` keys are the kebab-case component names (the `defineTheme` name). Each value maps a theme slot to a class string.
  It is applied after the theme's base, variant and compound layers and before the component's `ui` prop and `class`:
  `base < variant < compound < app config < ui < class`.
- `icons` and `colors` are described in the icon and colour sections above.
- The shape has no variant, compound, default-variant or slot keys. A per-slot class string is the only override.

## Generated UI data (`crate/src/ui_data.rs`, `crate/ui/ui-state.slint`)

`node generate.ts` also writes the tables the shared Rust/Slint resolver reads, so the native side parses utilities and
themes by table instead of hand-coded matches. Both files are in the `--check` set. The `crate` is not in the npm
`files` list, so `package.json` is unchanged.

- **`crate/src/ui_data.rs`** (std only, `#![forbid(unsafe_code)]` in the crate). Public items:
  - `Classes`, `Values`, `When`, `Compound`, `Theme`: the theme types, moved from the native `ui/themes.rs`.
  - `THEMES: &[Theme]`: one entry per spec `theme` block (146). `name` is the kebab-case spec name (`dropdown-menu`).
    `base` and `variants` are `(slot, classes)` lists. Array class values are joined with a space. A variant whose value
    is a string (`color: "auto"`) is not a table: it is a prop the component maps to a compound, so it is omitted.
    `compound.when` lists the non-class keys; boolean values are written `"true"` or `"false"`.
  - `StateDef { name, ui_state }`, `STATES`: the 48 states of `utilities.json`.
  - `Modifier { name, kind, shared, source, min_width }`, `MODIFIERS`, `GROUP_PREFIX` (`"group-"`). `min_width` is the
    shared breakpoint in px at the 16px root (`sm` 640, `md` 768, `lg` 1024, `xl` 1280), read from the `breakpoint` tokens.
  - `Value` (`Px`, `Percent`, `Em`, `Ms`, `Num`, `Bezier([f32; 4])`, `Css(&str)`), used by the `SCALE_*` tables. The
    `SCALE_*` names are `SCALE_` plus the scale name in SCREAMING_SNAKE_CASE (`SCALE_SPACING`, `SCALE_Z_INDEX`).
    Unitless numbers of the px scales (spacing, border and ring widths, radius, container, translate, blur, stroke)
    are `Px`. `TypeStyle { size, leading, weight, family }` feeds `SCALE_TYPE_STYLE`. `FontSize { size, leading }`
    feeds `SCALE_FONT_SIZE`. `ShadowLayer { x, y, blur, spread, light, dark }` feeds `SCALE_SHADOW`, with the colour
    of each theme as `crate::Rgba`. `SCALE_FONT_FAMILY` lists the family stacks.
  - Colour: `COLOUR_ROLES` (utility name to token path), `COLOUR_INTENTS` (name to `[text, bg, border, ring]` role
    names), `COLOUR_PALETTES` (name to ramp path), `COLOUR_SHADES`, `COLOUR_BARE_SHADE`, `COLOUR_PALETTE_ROLES`
    (`PaletteRole { name, shade, dark_shade, generated }`), `COLOUR_KEYWORDS`.
  - `Tone { utility, group, shade, replaces }` and `TONE`: the `color`-prop utilities (`bg-tone`, `text-tone-base`).
  - `GROUPS: &[(group, css property)]`, and `GROUP_OVERRIDES: &[(group, [groups it replaces])]`: the conflict table.
  - `FAMILIES: &[(id, shared)]` and `PATTERNS: &[Pattern]`. A `Pattern` is a `keyword` (exact), or a `prefix` plus
    `-` and a `values` scale (`negative` allows a leading `-`), or a `matches` regular expression (web only). `shared`
    is the platform, `kind` is `colour` for the colour patterns, and `group` is the conflict group. A resolver matches
    the longest prefix first (`px` before `p`, `border-x` before `border`).
- **`crate/ui/ui-state.slint`**: `export struct UiState`, one `bool` per state, named by its `uiState` (`hovered`,
  `pressed`, `focus-visible`, `active-item`, `drop-top`, ...). It replaces the hand-written `UiState` in
  `rimelight_ui/ui/ui.slint` of the native repo; the native change (delete that struct, import this one) is still to do. The `unselected`,
  `closed`, `inactive` and `unchecked` states are their own bools; the component sets them, the resolver does not
  derive them.

Not expressible as tables (left to the resolver, for the owner to decide): the grammar of arbitrary values (`[12px]`,
`[#abc/50]`, `[var(...)]`, `[prop:value]`) and the `/alpha` suffix, the `!` important suffix and the `group-<state>` rule
(a parameter, so the resolver reads `GROUP_PREFIX`). The `hover`/`focus` states map to `hovered`/`focused`, but
`group/<name>` and the `has-*`, `not-*` and `peer-*` selectors are web-only and have no table.

## Stories (`spec/stories/<name>.json`, README 5.1)

One file per spec component (every component has one), named after the component in kebab case (`Button` is `button.json`,
`AvatarGroup` is `avatar-group.json`). `generate.ts` checks every file against `spec/components/` and fails on any
unknown key, prop, slot, enum value or palette and size name. It writes `generated/stories.json`, the `stories` and the
per-component `examples` of `generated/docs.json`, `crate/ui/generated/stories/<name>.slint` and
`crate/src/stories_data.rs`. All of them are checked by `--check`.

```jsonc
{
  "id": "components/button",          // components/<kebab component>, unique
  "title": "Button",
  "component": "Button",              // a spec component name
  "slintMarkup": "hand-written",      // optional: the Slint markup of the story is written by hand in the native gallery
  "samples": {                        // optional named data, used through { "$sample": "name" }
    "team": [ { "alt": "Ana Souza", "text": "AS" } ]
  },
  "variants": [                       // the first variant is "default"; ids are lowercase slugs, unique
    {
      "id": "default",
      "title": "Default",
      "afterRender": "none",          // none | focusFirstChip | focusSidebar | openPopover (gallery actions)
      "steps": [                      // optional, web gallery only: { "do": "focus|hover|press|open", "path": [0, 1], "key": "Enter" }
      ],
      "tree": [ Node, ... ]           // one or more nodes, laid out in a column
    }
  ]
}
```

**Nodes.** A node is either a component or a layout.

| Node      | Keys                                                | Renders as                                                                          |
| --------- | --------------------------------------------------- | ----------------------------------------------------------------------------------- |
| component | `component`, `props`, `slots`, `children`, `forced` | the spec component (web `RL<Name>`, Slint `Name`)                                   |
| layout    | `layout` (`row` or `column`), `caption`, `children` | a flex row or column (Slint Horizontal/VerticalLayout); a caption is shown above it |

**Layout constants.** One table, `STORY_LAYOUT` in `generate.ts`, written to `generated/stories.json` and `docs.json` as `layout`.
The Slint story markup is generated from it and the web gallery reads it from the bundle (CSS custom properties `--story-*`), so both
renderers lay a story out with the same values. Lengths are px.

| Constant       | Value        | Applies to                                                                         |
| -------------- | ------------ | ---------------------------------------------------------------------------------- |
| `pagePadding`  | 24           | inset of the story card in the stage, on every side (applied by the gallery hosts) |
| `sectionGap`   | 24           | between the top-level nodes of a variant                                           |
| `rowGap`       | 12           | between the children of a `row` layout                                             |
| `columnGap`    | 12           | between the children of a `column` layout                                          |
| `captionGap`   | 6            | between a layout's caption and the layout                                          |
| `captionType`  | `caption`    | the type style of a caption (Noto Sans, 12px, line height 16px, weight 400)        |
| `captionColor` | `text.muted` | the colour token of a caption                                                      |

Content aligns to the start on both axes in rows, columns and the page; it is never stretched. A Slint layout stretches its children
across the cross axis, so the generator wraps each placed node in a layout of the other axis with `alignment: start` and sets
`alignment: start` on every layout. A web row wraps when it is too narrow; a Slint row does not.

- `props`: spec prop names in camelCase (`leadingIcon`). Values are checked against the prop's type: `enum` values,
  `palette` and `size` names, numbers, strings, booleans, and lists of spec models (`[AvatarItem]`, filled with each
  field's default when left out). A prop with `platforms` must list both `web` and `slint`, or the shared story fails.
- `slots`: slot name to a node, a list of nodes, or text. `children` is not a slot key; use `children`.
- `children`: text (the spec component must have a `children` slot) or a list of nodes.
- `forced`: at most one of `hover`, `active`, `focus`. It is story data only: no component prop and no Slint `forced-state` is written. The web gallery applies it; the
  TSX example does not show it.
- Generator mapping: the web `props` keep camelCase; Slint gets kebab-case (`leading-icon`); enums are
  `<Component><Prop>` (`ButtonVariant.solid`), palettes `UiPalette.<name>`, sizes `Size.<name>`, a `length` gets `px`.
  Enum types must exist in the generated `enums.slint`.
- A **blank story** is one default variant whose tree is an empty layout: `"tree": [{ "layout": "column", "children": [] }]`. It has
  no code, so the component's page shows the usage built from its props. A blank story is a story: it is what a component
  has until its variants are written.
- `slintMarkup: "hand-written"` marks a story whose Slint markup is written by hand in the native gallery (`ui/*-stories.slint`,
  registered in `registry.rs`). The generator writes no markup and no `stories_data` entry for it; the native test checks that the
  story is a registry story with markup.
- Slint markup is written only when every component the story uses has no slint exclusion. The other stories still have JSON and TSX examples.

**Differences from `PreviewNode`** (`apps/rimelight.com/src/components/docs/DocBlocks.tsx`). `PreviewNode` is
`{ html } | { tag, props, children }`, where `tag` is a registry key. A story node instead names the spec component
(`component`), so the web and Slint sides resolve the same name; `props` are validated against the spec; `slots` and
`forced` are new; layout nodes are new; `html` is not allowed (raw HTML is not platform-neutral). `children` may be
text, as in `PreviewNode`.

**Variants and the native registry.** The variant ids of a generated story are the ids of the native `registry.rs`
entry, so the coverage test sees the same ids. Story ids follow the spec name, so the native registry ids
`components/tag` and `components/avatar-stack` are `components/chip` and `components/avatar-group` here; the native
entries are renamed when their component moves to the spec (no alias).

**Generated outputs**

| Output                                    | Content                                                                                                                                                                                       |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `generated/stories.json`                  | the resolved stories (samples substituted, model fields filled)                                                                                                                               |
| `generated/docs.json`                     | `stories` (resolved), per component `stories` (ids) and `examples` (TSX and Slint for each variant); `snippets` is the first example, or the prop-based snippet for a component with no story |
| `crate/ui/generated/stories/<name>.slint` | `export component <Name>Story`: `in property <int> variant` (the variant index) and one `if root.variant == i` block per variant                                                              |
| `crate/src/stories_data.rs`               | `STORIES: &[Story]`: `id`, `title`, `component`, `slint_component`, `variants` (`id`, `title`, `after_render`), for the Slint-side stories                                                    |
