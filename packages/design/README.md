# @rimelight/design

Design tokens for the Rimelight apps. `tokens.json` is the single source of truth (format and rules in
[SCHEMA.md](SCHEMA.md)). Everything under `generated/` and `crate/ui/tokens.slint` and `crate/src/generated.rs` is
produced from it.

## Regenerate

```sh
pnpm --filter @rimelight/design generate   # node generate.ts
pnpm --filter @rimelight/design check      # node generate.ts --check (CI)
```

The generator has no dependencies and runs on Node with type stripping. `--check` exits 1 when an output is stale or a
contrast check fails. Contrast results are written to `generated/contrast.md`.

## Outputs

| Path                     | Consumer                                                                            |
| ------------------------ | ----------------------------------------------------------------------------------- |
| `generated/tokens.css`   | Web (`@rimelight/ui`): CSS variables with `light-dark()`, `[data-theme]` switch     |
| `generated/tokens.json`  | Web preset: every token resolved to a value                                         |
| `generated/contrast.md`  | Human review of every checked colour pair                                           |
| `crate/ui/tokens.slint`  | Slint apps: `Tokens` global (zoom, text scale, names as in Space) and `ThemeChoice` |
| `crate/src/generated.rs` | Rust: `tokens` constants and the `ROLES` table                                      |

`space-rename-map.json` is not generated. It lists the Rimelight Space property names that still differ from the Slint
names here (the control and icon scales). `node generate.ts --check` does not read it.

## Consumers

- `crate/` (`rimelight_design`): Rust crate, no dependencies, `unsafe` forbidden. Standalone; not a member of any
  Cargo workspace.
- `@rimelight/ui`: reads `generated/tokens.css` and `generated/tokens.json`.

Do not edit the generated files. Change `tokens.json` and regenerate.

---

# Parity plan: `@rimelight/ui` (Solid) and `rimelight_ui` (Slint)

Status: plan, written 2026-12-08; this paragraph updated 2026-12-21. Phases 0 to 3 are done and phase 4 (galleries and parity tooling) is done except the live Slint view (see 5.3 and 5.4). Phase 5 is in progress: Tier 1 is done and passes the parity compare; Tiers 2 to 4 are migrated on native in part and have not been through the compare; Tiers 5 to 7 are out of scope for now (2026-12-17 owner decision: done means Space, Media and Personal run on the shared framework with no regressions, plus a working comparison gallery; ports for components no app uses follow gradually). Phase 6 has not started. Branches (neither merged to `main`, nothing deployed): web `parity-app-gaps` in `rimelight`, native `parity-apps-tier1` in `rimelight-native`; the old `parity-phase0` branch name in the phase entries below is the same line of work. The three apps compile and run on the shared library, and the owner has seen them look right. The 2026-12-21 entry in the phase 5 section below lists what is left. It extends the token work above (audit.md, SCHEMA.md,
rules.md) from colours and sizes to the components themselves: their API, their look and their behaviour.

## 1. Goal

The two libraries are one design system with two renderers. A component has:

- **the same name, props, slots, events and defaults** on both sides, apart from case (`leadingIcon` and
  `leading-icon`);
- **the same look**, from the same theme data and the same tokens;
- **the same behaviour**: keyboard, focus, states, accessibility (as far as each platform allows);
- **the same customisation**: `ui` and `class` take the same utility strings on both sides.

Internals may differ. A Slint component may be built in a completely different way from its Solid twin, as long as
the usage and the result match.

### Owner decisions (2026-12-08)

| #   | Decision                                                                                                                                                                                                                                                                                                                                                                                                                          |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Spec first. One machine-readable component spec is the source of truth. It starts from the **web vocabulary** (D5 in audit.md), and Slint renames to match.                                                                                                                                                                                                                                                                       |
| D2  | Full parity. Every component exists on both sides. A component may be platform-only only when the spec says so and gives a reason (for example the phone/window/browser mockups on the web, the window chrome and tray on native).                                                                                                                                                                                                |
| D3  | Enforcement: spec, generated code and CI checks on both repos, plus visual parity testing.                                                                                                                                                                                                                                                                                                                                        |
| D4  | Slint's experimental `named-slots` and `interfaces` features are adopted. Slint stays pinned (`=1.19.1`); every Slint upgrade checks the experimental syntax.                                                                                                                                                                                                                                                                     |
| D5  | Per-instance customisation uses **the same utility strings on both sides**: `ui: { root: "p-4 bg-elevated" }` and `class: "max-w-md"`. Slint resolves them at run time from the shared tables.                                                                                                                                                                                                                                    |
| D6  | Nothing is out of scope for change. Either side may be restructured to reach parity. No compatibility layers, aliases or shims: the new API goes in, and every consumer is fixed in the same change (web deprecated Button aliases included).                                                                                                                                                                                     |
| D7  | Shared components carry no app-specific flags (`on-sidebar`, `ghost-toggle`, `show-x`). A per-app look is a `ui`/`class` string or a composition of exported parts.                                                                                                                                                                                                                                                               |
| D8  | The spec is JSON, one file per component in `spec/components/`.                                                                                                                                                                                                                                                                                                                                                                   |
| D9  | IconButton folds into Button (`icon` with no label, which requires `tooltip`, on both sides). ButtonGroup and SegmentedControl fold into FieldGroup with Buttons using `active`. Owner rulings of 2026-12-10 add the other folds: Password into Input, Steps into Stepper, DatePicker and DateRangePicker into InputDate, TimePicker into InputTime, TagsInput into InputTags, PinInput into InputPin, and Drawer into Slideover. |
| D10 | The web gallery is hosted publicly as static files on Cloudflare.                                                                                                                                                                                                                                                                                                                                                                 |
| D11 | Docs pages show the web render live and code tabs for both platforms (TSX and Slint). No Slint preview in the docs; the side-by-side view lives in the gallery.                                                                                                                                                                                                                                                                   |
| D12 | The design package stays in the web monorepo. `rimelight-native` keeps the pinned git dependency, with an xtask command for the `rev` bump.                                                                                                                                                                                                                                                                                       |
| D13 | The Rimelight Iconify collection lives inside this package (`icons/`) and is published with it.                                                                                                                                                                                                                                                                                                                                   |
| D14 | Custom icons follow Lucide's drawing rules, checked by the build. Brand logos are exempt and marked multicolour.                                                                                                                                                                                                                                                                                                                  |
| D15 | Every component in the spec gets an automatic docs page. CMS entries only add prose around it.                                                                                                                                                                                                                                                                                                                                    |

**Owner decisions (2026-12-10)**

- **No aliases anywhere.** The `aliases` field is gone from the spec, SCHEMA.md. Renames are plain renames. Tag is deleted: Chip is the removable tag (Slint Tag becomes Chip) and Badge is the static label.
- **Corner overlays move to Avatar.** The web Chip's corner overlay is Avatar's `indicator` prop. Button does not overlay one.
- **Overlays.** `trigger` is a named slot, `open` is the one controlled value, `@children` is the only content slot in the popup. Header, body and footer are exported parts. Menu rows come from an `items` model, with DropdownMenuPanel and MenuItemRow parts. The web region slots (headerSlot, footerSlot, bodySlot, actionsSlot) and `triggerLabel` are removed.
- **Mockups** (BrowserMockup, PhoneMockup, WindowMockup) are not excluded; Slint is planned. RouteAnnouncer and ErrorBoundary stay excluded with their reasons.
- **Folds** as in D9. ListPage, BoardPage and DetailPage are app Domain compositions, not library components.
- **Checkbox** `checked` is one enum (unchecked, checked, indeterminate). `defaultValue` and `defaultOpen` are removed everywhere. `ariaLabel` is the one accessible-name prop.
- **Arrays.** SCHEMA.md gains a `[string]` array value type. `multiple` is on InputMenu, not Select.
- **Slideover** absorbs Drawer through `side` (left, right, top, bottom). Sheet is gone.
- **Table.** The web-only props stay in the spec with Slint status planned, and "deferred" is no longer used.
- **Chat set and marketing blocks** are not excluded (Slint planned). Dashboard shell parts stay library parts (tier 5).
- **State vocabulary (utilities).** One closed set of named states (`spec/utilities.json` `states`) replaces the web-only pseudo-classes, `data-[state=...]`, `aria-*` and `peer-`/`has-`/`not-` selectors in theme strings. Each state is a `state:` variant and a `group-state:` variant on the web, and a `UiState` field in Slint. `aria-disabled` is `disabled` and `aria-selected` is `selected`. Descendant selectors become theme slots. Viewports are min-width only. Owner ruling 2026-12-10.
- **Promoted:** Settings set (SettingsModal, SettingsSection, SettingsRow; tier 5), Handle (tier 4), ColorPicker parts (tier 6), FileUpload (tier 6, Slint planned), Editor Slint twin (tier 6). Shell parts (WorkspaceSwitchRow, FocusOverlay, UpdateWindow, SetupWindow, Tray) are platform-only and have no spec file.

## 2. Where things stand

### Repos and paths

| What                        | Where                                                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Web library                 | `rimelight/packages/ui` (`@rimelight/ui`, about 150 components in `src/components/<name>/`)                              |
| Web component meta          | `rimelight/packages/ui/src/meta` (extracts props, slots, emits and theme from the sources; `scripts/generate-meta.ts`)   |
| Design tokens and catalogue | `rimelight/packages/design` (this package)                                                                               |
| Slint library               | `rimelight-native/packages/ui/rimelight_ui` (about 70 `.slint` components in `ui/components/`)                           |
| Slint shell parts           | `rimelight-native/packages/ui/rimelight_shell`                                                                           |
| Slint rules in Rust         | `rimelight-native/packages/ui/rimelight_ui_kit`                                                                          |
| Slint compile check         | `rimelight-native/packages/ui_check` (instantiates every component; enforces the shared ScrollView)                      |
| Slint gallery               | `rimelight-native/packages/gallery` (interpreter, hot reload, headless `--screenshot`)                                   |
| Slint consumers             | Space, Media, Personal (`rimelight-native/apps/*`) and the `*_ui` packages (drive, mail, canvas, audit, notebook, tasks) |
| Web consumer                | `rimelight/apps/rimelight.com`                                                                                           |

`rimelight-native` takes `rimelight_design` as a git dependency pinned to a commit of this repo
(`rimelight-native/Cargo.toml`, `rev = "d1231382…"`). The gallery's catalogue test reads `components.yaml` through that
checkout.

### What already works

- Tokens: `tokens.json` feeds CSS, the web preset, the Slint `Tokens` global and Rust constants. Contrast is checked.
- Catalogue: `components.yaml` lists 156 concepts with status per platform and the prop names on each side.
- `rimelight_gallery/tests/catalogue.rs` checks that every component marked `slint: done` has a file and a story.
- The web meta extractor already knows every component's props, slots, emits and theme.

### What diverges

- **Vocabulary.** The web Button has `variant` solid/outline/soft/subtle/ghost/link/unstyled, `color` from the ten
  palettes, `size` xs to xl, `label`, `leadingIcon`. The Slint Button has `variant` primary/secondary/ghost/danger/link/
  danger-outline, `size` sm to lg, `text`, `leading-icon: image`, plus `on-sidebar`, `ghost-toggle`, `elide`,
  `square-corners`, `divider`, `end-inset`, `start-inset`, `forced-state` and others. Most components look like this.
- **Look.** The web look comes from theme data (`*.theme.ts`: slots, variants, compound variants as utility classes).
  The Slint look is hand-written per component (`property <Paint> paint: …` ternaries over `Tokens.button-*`). The two
  drift with every change.
- **Coverage.** About 70 components are web-only (chat, prose, editor, dashboard, page, pricing, mockups, carousel,
  tour, …) and about 30 are Slint-only (IconButton, ButtonGroup, Stat, ActivityFeed, Tile, RecentList, FilterBar,
  DescriptionList, the shell parts).
- **Names.** The same concept has different names: Modal/Dialog, Slideover and Drawer/Sheet, Separator/Divider,
  DropdownMenu/Menu, InputMenu/Combobox, FormField/Field, Empty/EmptyState, Error/ErrorState, Breadcrumb/Breadcrumbs.
- **Catalogue drift.** `components.yaml` paths still point at `crates/rimelight_ui` (the old Space repo), Media's
  column describes `ui/widgets.slint` from before Media moved into `rimelight-native`, and the gallery test carries
  allow-lists for entries the catalogue gets wrong (ActionRow, Tile, RecentList).

### How the web library is used (rimelight.com, 2026-12-08)

| Feature               | Uses | Notes                                                                                                    |
| --------------------- | ---- | -------------------------------------------------------------------------------------------------------- |
| Slot props (`xSlot`)  | ~250 | Most used: footer 29, leading 28, trailing 24, trigger 22, body 22                                       |
| Render-function slots | ~70  | `triggerSlot={(ctx) => …}`, and per-item ones: `itemSlot`, `daySlot`, `monthCellSlot`, `itemLeadingSlot` |
| `ui={{ slot: "…" }}`  | 68   | Title colour, padding, background, outline, border, radius, height                                       |
| `class` on components | 99   | Mostly layout (`w-full`, `max-w-md`, `h-10`, `min-w-44`), some text size                                 |
| `as`                  | 24   | Polymorphic tag                                                                                          |

## 3. What Slint 1.19.1 can do (verified)

Checked against the `i-slint-compiler-1.19.1` sources and with throw-away probes on `slint-viewer 1.19.1
--screenshot` (2026-12-08).

| Web feature                                      | Slint way                                                                                                                                                  | Verified |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Several named slots                              | `slot header; slot footer;` declared, placed as `header {}`, filled as `header << Thing {}`                                                                | probe    |
| Slot default content                             | `slot header << Text { text: root.title; }`                                                                                                                | probe    |
| Render-function slot with context                | Typed slot: `slot <TriggerCtx> trigger;` with an `interface`; the host binds `trigger { open: root.open; toggle => {…} }`, the caller's element reads them | probe    |
| Slots in overlays                                | The overlay **is** the popup: `component Dialog inherits PopupWindow { slot header; slot footer; … }`                                                      | probe    |
| Anchored overlay with a trigger                  | Trigger is a typed slot outside the popup; content is `@children` inside an inline `PopupWindow`                                                           | probe    |
| Per-item slot (`itemSlot`)                       | The item loop sits in a slot's default content; the caller replaces the whole slot with its own loop of the exported item part                             | probe    |
| Partial style objects                            | Partial struct literals: missing fields take their default                                                                                                 | probe    |
| Conditional rendering (`<Show>`, link vs button) | `if cond : Element {}`                                                                                                                                     | yes      |
| Open a URL                                       | `Platform.open-url(url)`                                                                                                                                   | source   |
| Runtime lookups (icons, utility strings)         | `pure callback` on a global, implemented in Rust                                                                                                           | known    |
| Element geometry for tests                       | `i-slint-backend-testing` `ElementHandle::find_by_element_id`, `size()`, `absolute_position()`                                                             | source   |

Limits that shape the design:

- A named or typed slot cannot sit inside `if`, `for`, `PopupWindow` or `ComponentContainer`, and is used once. An
  optional region is shown or hidden with `visible`, not `if`.
- Forwarding a named slot into a popup is an error (`The slot 'footer' cannot appear in a PopupWindow`). Making the
  component itself inherit `PopupWindow` works.
- Forwarding `@children` into a sub-component that inherits `PopupWindow` did not render the children in the probe.
  Use an inline `PopupWindow { … @children }` or inherit `PopupWindow` at the top.
- Typed slots cannot have default content yet.
- Closures only exist inline in `any`, `all` and `find-index`. No render functions.
- No class system and no style cascade: a style reaches an element only through properties.
- Popups are drawn inside the window and clamped to it, as web overlays stay inside the viewport.
- Accessibility roles: no `link` and no `dialog` role (Dialog uses `region`, as today).
- The host cannot tell whether a slot was filled.
- Experimental features are switched on by `slint-project.json` (`"experimental-features": ["named-slots",
  "interfaces"]`) or `SLINT_ENABLE_EXPERIMENTAL_FEATURES`. `slint-build` only reads the project file when it is given
  the project file or its folder; today the build scripts pass `ui/app.slint`.

## 4. Architecture

```
packages/design
  tokens.json                 colours, sizes, type, motion           (exists)
  spec/components/<name>.json one file per component: API + theme   (new, replaces components.yaml)
  spec/utilities.json         the shared utility language            (new)
  spec/stories/<name>.json    gallery stories as data                (new)
  icons/svg/*.svg             Rimelight icon sources (custom + logos) (new)
  generate.ts                 one generator for everything below

generated/docs.json           the docs bundle (section 4.10)         (new)
generated/icons.json          the `rimelight` Iconify collection     (new)

generated →
  web:   tokens.css, tokens.json (exist); component types, themes, utility allow-list, story data
  slint: tokens.slint (exists); enums, structs, slot interfaces, Ui global declaration
  rust:  generated.rs (exists); utility tables, theme tables, story markup, the spec as data for tests
```

### 4.1 The component spec

One JSON file per component in `spec/components/`. JSON, so `generate.ts` keeps its no-dependency rule. Each file holds:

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

#### Naming rules

| Concept          | Spec / web                                                           | Slint                                                        |
| ---------------- | -------------------------------------------------------------------- | ------------------------------------------------------------ |
| Component        | `Button` (file `RLButton`)                                           | `Button`                                                     |
| Prop             | `leadingIcon`                                                        | `leading-icon`                                               |
| Slot             | `leading` (web prop `leadingSlot`)                                   | `slot leading;` (filled `leading << …`)                      |
| Default slot     | `children`                                                           | `@children`                                                  |
| Event            | `click` (web prop `onClick`)                                         | `callback click();`                                          |
| Controlled value | `open` + `onUpdateOpen` (one value; no `defaultX` props, 2026-12-10) | `in-out property <bool> open` + `callback update-open(bool)` |
| Enum value       | `"solid"`                                                            | `ButtonVariant.solid`                                        |
| Part             | `RLMenuItem`                                                         | `MenuItem`                                                   |

The web's `onUpdate:x` pattern maps to one `in-out` property: the Slint caller binds it two-way (`<=>`). Every
controlled value is one value; the web `defaultX` props are removed (2026-12-10).

#### Type mapping

| Spec type                                      | TypeScript                    | Slint                                                                                |
| ---------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------ |
| `string`                                       | `string`                      | `string`                                                                             |
| `bool`                                         | `boolean`                     | `bool`                                                                               |
| `int` / `float`                                | `number`                      | `int` / `float`                                                                      |
| `length`                                       | `number` (px)                 | `length`                                                                             |
| `{ enum: […] }`                                | string union                  | generated `enum` (`ButtonVariant`)                                                   |
| `palette`                                      | `"primary" \| … \| "neutral"` | generated `enum Palette`                                                             |
| `size`                                         | `"xs" \| … \| "xl"`           | generated `enum Size`                                                                |
| `icon`                                         | `string` (icon name)          | `string`, resolved by `Icons.icon-for(name)`                                         |
| `[Struct]`                                     | `Struct[]`                    | `[Struct]` model                                                                     |
| `[string]` (also `[int]`, `[float]`, `[bool]`) | `string[]`                    | `[string]` array (a model of values, e.g. the `value` of InputMenu or CheckboxGroup) |
| `date`/`time`                                  | ISO string                    | `string` (ISO), helpers in Rust                                                      |
| optional                                       | `undefined`                   | the spec default (Slint has no undefined); a three-way choice is an enum with `auto` |

Every prop has a default in the spec. "Unset" means "the default".

### 4.2 Shared themes

The look moves out of code into data, so both renderers draw from the same source.

- The `theme` block of each spec file is today's `defineTheme(...)` config: slots, base, variants, compound variants
  and default variants, written as utility strings.
- The web resolver (`resolver.ts`) keeps working as it does. `*.theme.ts` becomes generated from the spec (or the
  resolver imports the spec data directly), so web theme edits happen in the spec.
- Slint components stop hand-writing paint. Each visual element reads a resolved style (4.3):

```slint
property <UiState> state: { hovered: ta.has-hover, pressed: ta.pressed, focus-visible: fs.has-focus, disabled: !root.enabled };
property <BoxStyle> root-style: Ui.box("button", "root", root.variant-key, root.ui.root + " " + root.class, root.state);
property <TextStyle> label-style: Ui.text("button", "label", root.variant-key, root.ui.label, root.state);
Rectangle { background: root-style.background; border-radius: root-style.radius; … }
```

`variant-key` is the variant selection as a string (`"variant=solid color=primary size=md"`), built by one
generated function per component.

- App-wide overrides (the web `UIConfig.ui.<component>` and `UIConfig.icons`) use one JSON shape on both sides. The web
  reads it from the Vite plugin config as today. Slint apps pass the same JSON to `rimelight_ui_kit::ui::configure`.
- Slint-only geometry that is not style (a popup's anchor gap, a list's virtualisation) stays in the component.

### 4.3 The utility language (`ui` and `class`)

`spec/utilities.json` defines the subset of utility classes that means the same thing on both sides. Its values come
from `tokens.json`, so `p-4`, `rounded-md`, `bg-elevated`, `text-primary-500` resolve to the same numbers everywhere.

**Families** (the final list is fixed in phase 2; each utility is either mapped or marked web-only):

| Family       | Examples                                                              | Slint target                                                |
| ------------ | --------------------------------------------------------------------- | ----------------------------------------------------------- |
| Spacing      | `p-4 px-2 pt-1 gap-2 space-y-2`                                       | layout padding and spacing                                  |
| Margin       | `m-2 mt-4 -ms-px`                                                     | root wrapper offset; adds to the preferred size             |
| Sizing       | `w-full w-64 h-10 min-w-44 max-w-md size-6 aspect-video h-[336px]`    | width/height/min/max/preferred, stretch                     |
| Colour       | `bg-elevated bg-primary/10 text-muted border-default outline-primary` | brush/colour from roles, palettes and ramps; `/NN` is alpha |
| Border       | `border border-2 border-x rounded-md rounded-full rounded-t-none`     | border width, colour, per-corner radius                     |
| Outline/ring | `outline-2 outline-offset-2 ring ring-inset`                          | an outline rectangle drawn by the component                 |
| Text         | `text-sm font-medium leading-none truncate uppercase text-center`     | font size, weight, family, elide, transform, alignment      |
| Effects      | `shadow-md opacity-75 backdrop-blur`                                  | drop shadow, opacity, backdrop blur                         |
| Visibility   | `hidden sr-only`                                                      | `visible`, accessible-only text                             |
| Alignment    | `justify-between items-center self-end`                               | layout alignment of the component's own layout              |

**Modifiers:** `hover:` `active:` `focus-visible:` `disabled:` `aria-selected:`/`data-[state=open]:` (mapped to
`selected`, `open`, `checked`, `invalid`), `dark:`, breakpoints `sm: md: lg:` (from the viewport width), group
position `first: last:`, and `!` (important). Arbitrary values `[…]` are allowed for lengths and colours. Arbitrary
selectors (`[&:not(:first-child)]`) and keyframe animations are web-only; themes that need them get a named state
instead (`grouped`, `first`, `last`).

**Merge rule** (both sides): later classes win per property, so `theme base < variant < compound < app config < ui
< class`, and `!` wins over everything. The web gets the same rule from a tailwind-merge-style pass in `cx` (today's
`cx` only joins strings and relies on CSS order).

**Slint runtime** (`rimelight_ui_kit::ui`, Rust):

```slint
export struct UiState { hovered: bool, pressed: bool, focus-visible: bool, disabled: bool, selected: bool,
                        open: bool, checked: bool, invalid: bool, first: bool, last: bool }
export global Ui {
    pure callback box(component: string, slot: string, variants: string, extra: string, state: UiState) -> BoxStyle;
    pure callback text(component: string, slot: string, variants: string, extra: string, state: UiState) -> TextStyle;
    pure callback layout(component: string, slot: string, variants: string, extra: string, state: UiState) -> LayoutStyle;
}
```

- `dark`, `zoom-factor`, `text-factor` and the viewport come from `Tokens` and are passed in by the generated helper,
  so a theme or zoom change re-resolves.
- The parser interns each `(component, slot, variants, extra)` string into a parsed rule set once; state is applied
  per call. Bindings only re-run when an input changes, so a hover costs one cached lookup.
- Every app installs the handlers once per window (`rimelight_ui_kit::ui::install(&window)`); the gallery's interpreter
  installs them with `set_global_callback`. The same code runs on desktop, Android and wasm.
- Unknown utilities: in debug builds Slint logs them once; `ui_check` fails on string literals in `.slint` files that
  use utilities outside the subset. On the web, a lint rule reports `ui`/`class` values on RL components that use
  web-only utilities, so cross-platform code stays inside the subset.

### 4.4 Slots, overlays and items

- **Simple slots** (`leading`, `trailing`, `header`, `footer`, `title`, `description`, `actions`, …): named slots with
  the component's default content where the web has one (an icon from `leadingIcon`, a title from `title`).
- **Context slots** (web render functions with `ctx`): typed slots. The spec's `context` becomes a generated
  `interface` (`MenuTriggerCtx { in property <bool> open; callback toggle(); }`). The caller's element declares the
  same members.
- **Modal overlays** (Modal, Slideover, Drawer, CommandPalette, ConfirmDialog): the component inherits `PopupWindow`
  and declares its slots. The scrim, focus trap and focus return that `dialog.slint` already implements move with it.
- **Anchored overlays** (Popover, DropdownMenu, ContextMenu, Tooltip, Select, InputMenu, HoverCard): the trigger is a
  typed slot outside the popup; the content is `@children` (or the item model) inside an inline `PopupWindow`.
  Header/footer inside an anchored panel come from an exported panel part placed in the content.
- **Item lists** (Menu, Select, Table, Tree, Tabs, Calendar, Timeline, …): the item model carries the display fields
  the web items have (label, icon, avatar, description, kbds, badge, color, disabled, children). Custom rows: the
  component's loop sits in a `rows` slot (default content) and the component exports its item part (`MenuItem`,
  `TableDataRow`, `TableCellData`, `CalendarDay`) with its behaviour built in. The caller replaces `rows` with its own loop.
  Keyboard and highlight state reach the parts through a generated context struct the parent exposes. The web keeps
  `itemSlot`/`daySlot`, documented as the same feature.
- Regions that may be empty use `visible`, never `if`, because a slot cannot sit in an `if`.

### 4.5 Icons

**Today.**

- Web: UnoCSS `presetIcons` with Iconify JSON collections (`@iconify-json/lucide`; two versions, 1.2.158 and 1.2.163,
  are in the lockfile; `@iconify-json/logos` too). An icon is a class (`i-lucide-house`). Names go through
  `DEFAULT_ICONS` and `UIConfig.icons`, and `set:name` becomes `i-set-name`.
- Slint: 273 SVG files copied by hand into `rimelight_ui/assets/icons`, one `@image-url` property each in the `Icons`
  global, plus `Icons.icon-for(name)`. 258 are Lucide icons. 15 are custom or renamed: `block-add-above`,
  `block-add-below`, `block-duplicate-above`, `block-duplicate-below`, `fit`, `list-indent`, `md-editor`, `palm-tree`,
  `record`, `resize`, `save-as`, `text-scan`, `type-mono`, `type-sans`, `type-serif`. Some are Lucide icons under an
  old or different name (`palm-tree` is Lucide `tree-palm`). The Lucide copies have no recorded version.

**Options.**

| Option                                                                                            | What it means                                                                                   | Verdict         |
| ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------- |
| A. Keep both as they are, sync by hand                                                            | Two icon sets that drift; custom icons missing on the web                                       | No              |
| B. Own Iconify collection for custom icons only, Lucide from `@iconify-json/lucide` on both sides | Custom icons get the `rimelight:` prefix; Lucide stays `lucide:`; both sides read the same JSON | **Recommended** |
| C. One merged `rimelight` collection holding Lucide plus custom                                   | One prefix, but we re-publish Lucide on every Lucide release and hide where an icon comes from  | No              |
| D. Publish the custom collection to the public Iconify API                                        | Not needed: UnoCSS and the Slint generator both read the JSON at build time, offline            | Optional later  |

**Recommended design (B).**

1. A Rimelight Iconify collection in IconifyJSON format (`prefix: "rimelight"`), in this package (D13): SVG sources in
   `icons/svg/`, built by the generator with `@iconify/tools` into `generated/icons.json` (clean-up, `currentColor`).
   The build enforces Lucide's rules on every non-logo icon (D14): 24×24 view box, 2 px stroke, round caps and joins,
   no fills. It is published with `@rimelight/design` (export `@rimelight/design/icons.json`). UnoCSS loads it through
   `presetIcons({ collections: { rimelight: () => import("@rimelight/design/icons.json") } })`, which `@rimelight/ui`'s
   preset does for consumers.
2. One Lucide version for everything: `@iconify-json/lucide` pinned once in the workspace; the duplicate version goes.
3. Icon names everywhere are `set:name` (`lucide:house`, `rimelight:block-add-above`, `logos:github`). The spec holds the
   semantic alias table (`loading` → `lucide:loader-circle`, `close` → `lucide:x`), which feeds `DEFAULT_ICONS` on the web
   and `icon-for` on Slint. App config can override aliases on both sides (same JSON shape, section 4.2).
4. Slint icons are generated, not copied: the generator reads the same Iconify JSON files, writes the SVGs that the spec
   and the apps use, and writes the `Icons` global (`icon-for` over every name, plus the alias table). Unused icons are
   not bundled. A name that is not in any collection fails `ui_check` and the web lint.
5. Renamed icons are fixed to the Lucide name in every consumer (`palm-tree` → `lucide:tree-palm`); only icons Lucide
   really lacks go into the Rimelight collection.
6. Brand logos (Rimelight, Space, Media, Personal) go into the collection too, as multicolour icons, so the docs, the
   galleries and both libraries use one source.
7. The docs and both galleries get an icon browser (Foundations → Icons) that lists both collections from the JSON,
   with search and copy-name.

### 4.6 Links and navigation

`href`, `external`, `target` and `localize` are spec props on both sides. On Slint, a component with `href` calls a
`Router` global (`callback navigate(href: string)`) for internal links, which each app wires to its own routing, and
`Platform.open-url` for external ones. `as` is web-only. Slint has no `link` role, so a link announces as a button;
this is a documented platform gap, tracked until Slint adds the role.

### 4.7 Built-in strings and locale

Strings a component draws itself (close, loading, no results, pagination labels) come from a shared locale table in
the spec with `en` and `pt`. The web reads it from `src/locale`; Slint gets a generated `UiStrings` global whose
values the app sets for the current locale. Today Slint takes them as props (`close-label`); those props go.

### 4.8 Surfaces and scoped looks (no flags)

The web scopes looks with CSS variables on a container (the navy sidebar). Slint has no cascade. Under D7, a scoped
look is expressed with utility strings: the shell's sidebar parts pass `ui`/`class` strings that use the sidebar
roles (`text-sidebar hover:bg-sidebar-hover`), and the web shell uses the same strings. `on-sidebar`,
`ghost-toggle`, `square-corners`, `forced-state` and similar flags are removed. `forced-state` (for captures) moves to
the gallery: a story variant sets the `UiState` directly through a gallery-only wrapper.

### 4.9 Generated code and checks

| Output                                                                                                 | Side  | Check                                                             |
| ------------------------------------------------------------------------------------------------------ | ----- | ----------------------------------------------------------------- |
| `*.types.ts` prop types with doc comments                                                              | web   | `tsc`; `generate.ts --check` fails when stale                     |
| Theme data for `defineTheme`                                                                           | web   | stale check                                                       |
| Utility allow-list and lint rule                                                                       | web   | lint in `vpr check`                                               |
| `ui/generated/*.slint`: enums, structs, slot interfaces, `Ui`/`UiStrings` globals, variant-key helpers | slint | `ui_check` compiles them                                          |
| `rimelight_design` Rust: utility tables, theme tables, spec as data                                    | rust  | unit tests in the crate                                           |
| Web conformance: meta extractor output vs spec                                                         | web   | `vpr test` fails on any prop, slot, event or default that differs |
| Slint conformance: `slint-interpreter` `ComponentDefinition` properties and callbacks vs spec          | rust  | test in `rimelight_gallery` (replaces `catalogue.rs`)             |
| Story coverage: every `done` component has stories on both sides with the same ids                     | both  | gallery tests                                                     |
| Visual and geometry parity (section 5)                                                                 | both  | parity job                                                        |

### 4.10 Documentation from the spec

**Today.** Component docs are CMS entries (doc pages in rimelight.com) with two special blocks:
`ApiDocumentationBlock` gets props and theme injected at render time from `@rimelight/ui/meta`, and
`ComponentShowcaseBlock` holds preview trees that were written into the CMS at migration time, so they go stale. A
second copy of the metadata sits in the database (`component_metadata`, `component_versions`,
`component_metadata_cache`, `component_dependencies`) behind `api/routes/docs.ts`. Prop descriptions live in JSDoc in
`*.types.ts`. Slint components have no docs pages. The CMS is moving into Rimelight Space, so the page format will
change again.

**Rule.** Everything that can be derived from the spec is never written by hand into a doc page. A doc page holds
prose and references; the references resolve from the spec at render time. A change to a component updates its docs
with no doc edit.

**What the spec carries for docs** (on top of 4.1):

| Field                               | Shown as                                                                                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `description`, `category`           | page header, search, navigation                                                                                                                   |
| props/slots/events/model/controlled | API tables with both spellings (`leadingIcon` / `leading-icon`), types, defaults, platform tags                                                   |
| `theme`                             | anatomy (the theme slots, which are also the `data-part` names and Slint element ids), the variant matrix rendered live, the theme config to copy |
| `keyboard`, `a11y`                  | keyboard table, accessibility notes, platform gaps                                                                                                |
| `strings`                           | built-in texts and their locale keys                                                                                                              |
| `tokens` (computed)                 | tokens the theme uses, linked to the Foundations pages                                                                                            |
| `platforms`, `excluded`             | availability badges and the reason for an exclusion                                                                                               |
| `guidance`                          | short design guidance written in the spec: when to use, when not, do/don't, related components                                                    |
| `since`, `changes`                  | the spec version that added or changed it (from the package version and the git history)                                                          |
| stories (5.1)                       | examples: live web render, Slint render, and generated code for both (TSX and `.slint`)                                                           |

Long-form prose (concepts, patterns, page layouts) stays in the CMS. Per-component prose that would drift with the API
(`guidance`, descriptions) lives in the spec, next to the API it describes, and is reviewed with it.

**The docs artefact.** `generate.ts` writes one versioned bundle, `generated/docs.json`: every component's spec,
resolved themes, stories, generated code snippets for both platforms, the icon index and the token index. It is
published with `@rimelight/design` (and readable by Rust through `rimelight_design`), so any renderer can use it: the
rimelight.com docs today, the Space-hosted CMS later, both galleries, and editor tooling.

**Doc blocks become references.** The CMS keeps a small set of reference blocks that store only a component name and
options, never the data:

| Block                       | Stores                          | Renders from the bundle                                                  |
| --------------------------- | ------------------------------- | ------------------------------------------------------------------------ |
| `ComponentHeader`           | component                       | name, description, platform badges, since                                |
| `ComponentApi`              | component, section filter       | props, slots, events, model tables                                       |
| `ComponentExamples`         | component, story ids (optional) | stories rendered live on the web, with code tabs for TSX and Slint (D11) |
| `ComponentAnatomy`          | component                       | parts diagram and variant matrix                                         |
| `ComponentA11y`             | component                       | keyboard and accessibility tables                                        |
| `ComponentGuidance`         | component                       | `guidance`                                                               |
| `TokenTable`, `IconBrowser` | filter                          | foundations                                                              |

These replace `ApiDocumentationBlock` and `ComponentShowcaseBlock`. The database copies of component metadata and
`api/routes/docs.ts`'s metadata endpoints are removed. A component page can also be generated with no CMS entry at all:
the docs route renders a default page (header, examples, API, anatomy, a11y, guidance) for every component in the
bundle, and a CMS entry only adds prose around it. Because the blocks only hold names, the move of the CMS into Space
carries them over as-is; the Space-side renderer reads the same bundle.

**Checks.** The docs build fails when a reference names a component, story or part that the bundle lacks. The spec
conformance test (4.9) fails when a prop has no description or a component has no story, so the docs cannot be thin.
`*.types.ts` JSDoc is generated from the spec, so editor hovers match the docs.

### 4.11 App components: harvest and replace

The library is not only what is in `@rimelight/ui` and `rimelight_ui` today. Space, Media and Personal, the shared
feature packages and rimelight.com each built components of their own, and many duplicate a library component or
each other. Parity covers them too.

**Inventory (2026-12-09, exported or file-level Slint components; names only, to confirm in phase 1):**

| Where                                                                     | Components                                                                                                                                                                                                                                                                                                                                                                              | Count            |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Space (`apps/rimelight-space`)                                            | pages, plus `Modal`, `FormField`, `SortHeader`, `StatusTag`, `ToolbarRule`, `FormatButton`, `PanelField`/`PanelRow`/`PanelValue`, `SectionTitle`/`ColumnTitle`/`CellText`, `CountBars`, `RecentIssue`, `HomeRow`, `WorkspaceSwitchRow`, `FocusOverlay`, `SpaceTray`, `UpdateWindow`                                                                                                     | 47               |
| Media (`apps/rimelight-media`, mostly `widgets.slint` and the page files) | `ToolButton`, `StageIconButton`, `ConfirmDialog`, `StatusBar`, `EmptyState`, `ColourLoupe`, `Swatch`, `Handle`, `Chip`, `PickerField`, `Tree`/`TreeRow`, `Section`/`KeyRow`/`FolderRow`, `SettingsModal`, `FileIcon`, `ColumnTitle`, `DetailLine`, `TrackPopup`/`SubtitlePopup`/`SpeedPopup`, `TrimHandle`, `WaveBars`, `Editor`/`MdLine`/`Preview`, `NavButton`, `SetupWindow`, `Tray` | 45 (21 exported) |
| Personal (`apps/rimelight-personal`)                                      | pages, plus `SettingsModal`, `SettingsSection`, `SettingsSubheader`, `ShortcutInfoRow`, `ProfilePresenceDot`, `PlaceholderPage`, `FocusCard`/`MetronomeCard`/`StretchCard`, `WorkspaceSwitchRow`, `FocusOverlay`, `PersonalTray`, `SetupWindow`, `UpdateWindow`                                                                                                                         | 31               |
| `drive_ui`                                                                | `DriveToolbar`, `DriveFolderTree`, `DriveGrid`, `DriveList`, `DriveItemMenu`, `DriveInspector`, `DriveUsageBar`, `DriveUploadsPanel`, `DriveDropOverlay`, editors                                                                                                                                                                                                                       | 12               |
| `audit_ui`                                                                | `AuditSwitch`, `AuditFilterField`, `AuditFilterBar`, `AuditLogTable`/`AuditLogRow`, `AuditBarList`, `AuditExportButtons`, panels and editors                                                                                                                                                                                                                                            | 13               |
| `canvas_ui`                                                               | `CanvasToolButton`, `CanvasChip`, `CanvasBusyChip`, `CanvasHandle`, `CanvasAvatars`, layers and panels                                                                                                                                                                                                                                                                                  | 14               |
| `mail_ui`, `notebook_ui`, `tasks_ui`                                      | pages, `NoteCardItem`, `TodoRowItem`, `PriorityWord`, `QuickTodoModal`                                                                                                                                                                                                                                                                                                                  | 11               |
| rimelight.com (`src/components`)                                          | `AppHeader`, `AppFooter`, `GuidesSidebar`, `WikiSidebar`, `StoreSidebar`, `NewsletterSignup`, `Turnstile`, OG cards (the `dev/` audit pages were removed 2026-12-21)                                                                                                                                                                                                                    | ~20              |

**Classification.** Every app component gets one of four outcomes:

| Class       | Meaning                                                                                                                                                       | Examples (first read)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Replace** | A copy of a library component. Delete it and use the library one, with `ui`/`class` strings for the local look.                                               | Media `ConfirmDialog` → Confirm, `EmptyState` → Empty, `ToolButton`/`StageIconButton` → Button with `icon`; Space `Modal` → Modal, `FormField` → FormField, `StatusTag` → Badge, `ToolbarRule` → Separator, `SortHeader` → Table sorting, `CountBars` → BarChart; Personal `ProfilePresenceDot` → PresenceDot, `PlaceholderPage` → Empty; `AuditSwitch` → Switch, `AuditFilterBar` → FilterBar, `AuditLogTable` → Table, `AuditBarList` → BarChart; `DriveUsageBar` → Meter, `DriveFolderTree` → Tree, `DriveItemMenu` → DropdownMenu/ContextMenu, `DriveToolbar` → Toolbar; Media `Tree`/`TreeRow` → Tree; `PriorityWord` → Badge                                                                                                                                                                                                                      |
| **Promote** | A generic pattern built in two or more places, or one the library lacks. It moves into the library (both platforms) or the shell, and every copy is replaced. | Settings set (Media `SettingsModal`/`Section`/`KeyRow`, Personal `SettingsModal`/`SettingsSection`/`SettingsSubheader`/`ShortcutInfoRow`); resize `Handle` (Media `Handle`/`TrimHandle`, `CanvasHandle`); status `Chip` (Media `Chip`, `CanvasChip`, `CanvasBusyChip`); key-value rows (Space `PanelField`/`PanelRow`/`PanelValue`, Media `DetailLine`) → DescriptionList; record rows (`HomeRow`, `RecentIssue`, `NoteCardItem`, `TodoRowItem`) → List item parts; file-kind icon (`FileIcon`, drive tiles) → Icon/AttachmentTile; drop zone (`DriveDropOverlay`) → FileUpload; uploads list → FileUpload parts; colour tools (`ColourLoupe`, `Swatch`, `PickerField`) → colour picker set; markdown editor (`Editor`/`MdLine`/`Preview`) against the web Editor; media controls (`WaveBars`, track/subtitle/speed popups) against the web Audio/Video |
| **Shell**   | Native app frame shared by the apps, platform-only (D2) with a reason. Moves into `rimelight_shell`, one copy.                                                | `SetupWindow`, `UpdateWindow`, `FocusOverlay`, `WorkspaceSwitchRow`, `SpaceTray`/`PersonalTray`/Media `Tray`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| **Domain**  | Feature UI (pages, editors, inspectors, canvas layers). It stays in its app or feature package, but is built only from library and shell parts.               | The pages, `CanvasPage` and its layers, `DriveInspector`, `AuditVerifyPanel`, `MailPage`, Personal cards (as Card compositions)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

rimelight.com follows the same rules: `AppHeader`, `AppFooter` and the sidebars become compositions of the library
Header, Footer, Sidebar and NavigationMenu; `NewsletterSignup`, `Turnstile` and the OG cards stay as site Domain
components; `ColorTestingMatrix` and `/dev/components` with its audits were removed on 2026-12-21; the web
gallery (5.2).

**Rules that keep it from coming back** (checked in `ui_check` for Slint and the web lint):

- App and feature-package markup uses no raw colours, lengths for paint, or font sizes: only `Tokens`, library
  components and `ui`/`class` strings. Layout lengths for a page's own structure are allowed.
- An app may not define a component whose name matches a library component (`Modal`, `FormField`, `Chip`,
  `ConfirmDialog`, `EmptyState`, `StatusBar`, `Tree`…).
- A pattern found in a second app is promoted, not copied (the review lists in phase 1 record each one).

### 4.12 Spec changes across repos

Spec changes reach `rimelight-native` through the `rimelight_design` git revision. Every spec change that affects
Slint lands in this repo first; the matching `rimelight-native` change bumps `rev` and fixes all Slint consumers in
one commit.

## 5. Galleries and side-by-side checking

### 5.1 One set of stories

Stories become data in `spec/stories/<component>.json`: a story id (`components/button`), a title, variants, and for
each variant a small tree of components with props, slot contents and sample data. It reuses the shape of the docs
site's `PreviewNode` (`apps/rimelight.com/src/components/docs/DocBlocks.tsx`).

- The generator writes Slint story markup from it (today hand-written `stories.slint` and `component-stories.slint`,
  and the `if root.story == N` chain in `gallery.slint`), and the Rust registry entries (`registry.rs`).
- The web gallery renders the same tree at run time.
- Stories that need real logic (the shell, the page templates, drag and drop) stay hand-written on each side with the
  same id. The coverage test checks that both sides have every id.

### 5.2 Web gallery

A new app, `rimelight/apps/gallery` (Vite + Solid, static, hosted publicly under D10). Not a route in rimelight.com,
which carries auth, i18n routing, the CMS and SSR that a gallery does not need. It grows out of the existing
`/dev/components` page in rimelight.com (`components/dev/ComponentAuditShell.tsx` and one `*.audit.tsx` per
component, with sandbox, scenarios, checklist and code tabs): the scenarios become spec stories, the sandbox becomes
the props panel driven by the spec, the checklist becomes the definition of done (phase 5) shown per component, and
the route in rimelight.com was removed on 2026-12-21 together with the audits (the scenarios live on as spec stories).

**Server rendering and hydration.** The audit pages exist mainly to verify features and catch hydration errors, so the
gallery renders every story the way rimelight.com does: on the server with Solid's SSR (`@solidjs/web`), then hydrated
in the browser. A client-only gallery would never see a hydration error.

- Dev: the Vite dev server renders each story request on the server and hydrates it, so hydration warnings show in the
  browser console while working, as on rimelight.com.
- Build: every story × variant is prerendered to static HTML (with the hydration script), so the hosted gallery stays
  static files (D10) and still hydrates real server output.
- A story can also be opened client-only (`?ssr=off`) to tell a hydration problem from a rendering one.
- The story page marks itself `data-hydrated` when hydration finishes, so tests know when to check.

- The same frame as the native gallery: sidebar of stories by section (Foundations, Components, Templates, Shell),
  toolbar with theme, locale, viewport (desktop/tablet/phone), text scale (100–200 %), reduced motion and chrome.
- The same URL state as the native flags: `?story=components/button&variant=loading&theme=dark&locale=pt&viewport=phone&scale=125&motion=reduced&chrome=off`.
- A Foundations section driven by `tokens.json`: ramps, roles, contrast, type, spacing, radius, shadows, icons.
- Hot reload through Vite.

### 5.3 Slint gallery on the web

`rimelight_gallery` gets a wasm32 build (its README already lists "web gallery builds" as not built). The interpreter
runs on wasm; the hot-reload watcher and the testing backend are native-only and are compiled out. The page loads the
gallery's `.slint` sources bundled at build time. A small `wasm-bindgen` entry point lets JavaScript set the story,
variant and toolbar state, and reports them back.

### 5.4 Side by side

The web gallery gets a **Parity** view (`/parity?story=…`):

- **Split:** the Solid story on the left, the Slint wasm gallery (chrome off) on the right, at the same size. One
  toolbar drives both through URL state and `postMessage`.
- **Overlay:** the two stacked with an opacity slider and a difference blend, to see 1 px shifts.
- **Report:** the latest automated results for the story (5.5) with the diff images.

**Status (2026-12-21).** The Parity view as built shows the live Solid story on the left and a static PNG of the native gallery's own capture on the right (`apps/gallery/parity-out/slint/<story>/<variant>.<theme>.<viewport>.png`, written by `rimelight_gallery --capture-all`). The captures are made by hand and are not refreshed by any build or CI job, so they are only as current as the last run. The wasm bundle and the iframe protocol described above exist (`cargo xtask gallery-wasm`) but the view does not use them: the wasm build bundles only the `.slint` sources, not the fonts and icon files they reference, and nobody has yet fixed that or measured the result. Overlay mode works on the PNG.

Native desktop rendering can differ slightly from wasm (font rasterisation, GPU renderer), so the automated checks
use native captures; the browser view is for people.

### 5.5 Automated parity

A parity job on both repos' CI (and runnable locally) for every story × variant × theme × viewport:

1. **Slint capture:** `rimelight_gallery --story <id#variant> --theme … --chrome off --screenshot` (exists; headless,
   software renderer), plus a geometry dump: the gallery walks elements with `find_by_element_id` and writes the
   position and size of every element whose id is a spec part name (`root`, `label`, `leading`, …).
2. **Web capture:** Playwright opens the web gallery's story at device pixel ratio 1 and the same size, takes a
   screenshot, and dumps `getBoundingClientRect()` for elements carrying `data-part` with the same names.
3. **Compare:**
   - geometry: every part's box difference in px (the main signal; robust to font anti-aliasing);
   - colour: sampled pixels at part centres and borders within a small ΔE;
   - image: a perceptual diff with anti-aliasing ignored, reported as a heatmap and a score.
4. **Web-only checks**, on the prerendered (SSR) story pages: the checks record any hydration warning or error, any
   console error, any uncaught exception, and on a difference between the server HTML and the hydrated DOM (compared
   after `data-hydrated`, ignoring generated ids). The same pass runs the story's interaction steps (open, select,
   type, keyboard) where the story defines them, and an axe accessibility check.
5. Results land in a JSON + HTML report that the Parity view reads.

The `data-part` attribute (web) and element ids (Slint) come from the spec's theme slot names, so the two line up by
construction.

### 5.6 Running and hosting

- **Locally:** `vp dev` in `apps/gallery` serves the Solid gallery with hot reload. The Slint side is a prebuilt wasm
  bundle (a `cargo xtask` target in `rimelight-native` writes it into the gallery's static folder); the native
  gallery still runs as today with `cargo run -p rimelight_gallery`. Nothing needs a server.
- **CI:** the parity job builds the gallery as static files, serves them on a local port for Playwright, and keeps the
  report and the static site as build artefacts.
- **Hosting (D10):** the build output is static HTML, JS, CSS and wasm, hosted publicly on Cloudflare as a Worker
  with static assets and no server code (for example `gallery.rimelight.com`). It deploys from CI on every merge to
  the main branch, with the latest parity report included. The rimelight.com docs link from each component page to
  its gallery story and the side-by-side view.

## 6. Phases

Each phase ends with a check the owner can run. Builds and tests follow the repo rules (one build per batch, by the
main session; scoped tests).

### Phase 0: groundwork and spikes

1. Switch on `named-slots` and `interfaces`: add `slint-project.json` to each Slint crate (or point `slint-build` and
   the interpreter at it), and confirm the build scripts, `ui_check`, the gallery and the wasm builds all see it.
2. Spike four components end to end on Slint with the new mechanisms: Button (utility-driven theme, icon names,
   href), Card (header/body/footer slots, `ui` and `class`), Modal (inherits `PopupWindow` with slots, focus trap),
   DropdownMenu (typed trigger slot, item model, replaceable `rows`).
3. Spike the Rust utility resolver with the families needed by those four, and measure: binding re-evaluations on
   hover, frame time with 500 buttons, startup cost, wasm size, Android.
4. Check Slint text parity points: line height, letter spacing, `truncate`, `uppercase`, font weights, on all three
   renderers.
5. Fix the catalogue drift (paths, Media column, the gallery allow-lists) so the starting point is accurate.

Exit: the four spikes render in the native gallery with `ui`/`class` strings from the web examples, and the measures
are acceptable. If the resolver costs too much, the fallback is generating per-component Slint style functions at
build time from the same theme data (same usage, no runtime parsing).

**Results (2026-12-09).** Code in `rimelight-native` branch `parity-phase0`: `rimelight_ui/ui/ui.slint` (the `Ui`, `UiText`
and `Router` globals, `UiState`, `UiEnv`, `BoxStyle`, `TextStyle`, `Palette`, `Size`), `rimelight_ui_kit::ui` (the
resolver, the four web themes as data) and `wire_ui!`, `rimelight_ui/ui/spike/` (Button, Card, Modal, DropdownMenu),
gallery stories `components/spike-button-card` (variants `text`, `stress`) and `components/spike-overlays`.

| Step | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1    | Every Slint compile loads a `slint-project.json` (edition 1.19, `named-slots`, `interfaces`): the app and test build scripts, `ui_check`, the gallery interpreter. The two multi-file test crates write one project file per entry into `OUT_DIR`. Workspace clippy is clean.                                                                                                                                                                                |
| 2    | All four spikes draw only from `Ui.box`/`Ui.text` and render in the gallery in light and dark. Button matches the web variants, palettes, sizes, icons, loading, block and `ui`/`class` strings. Card renders header, description, body and footer slots. Modal renders scrim, header slot, `@children` body and footer slot. DropdownMenu renders label, icons, kbds, separator, checkbox and disabled rows; the caller's `rows` loop replaces the default. |
| 3    | Resolver, release build: 156 ns per warm call (500 buttons ≈ 78 µs per full re-resolve), 78 µs for the first cold parse. 13 unit tests. Compiles for `wasm32-unknown-unknown` and `aarch64-linux-android`. Gallery capture (debug, interpreter): 500 resolver-driven buttons add ~1.2 s to a ~4.5 s cold start that is mostly compiling the gallery markup. wasm size and on-device Android not measured.                                                    |
| 4    | Software renderer: weights 400–700, `letter-spacing`, `elide`, `to-uppercase()`, wrap and `line-height-factor` all work. femtovg and skia not compared: headless capture (`take_snapshot`, `slint-viewer --screenshot`) always renders in software, so this needs windowed captures.                                                                                                                                                                         |
| 5    | `components.yaml` paths, Media column and statuses fixed; the gallery allow-lists removed. The gallery test sees it after the `rimelight_design` rev bump.                                                                                                                                                                                                                                                                                                   |

**Findings that change the design** (questions in section 9):

1. A component that inherits `PopupWindow` exists only while shown, so its own `changed open`/`init` cannot open it,
   and calling `show()` from its `init` recurses. Section 4.4's "Modal inherits PopupWindow" gives slots but not the web's
   controlled `open`: the owner must call `show()`/`close()`.
2. DropdownMenu cannot expose `rows` (a slot cannot be forwarded into a popup). Custom rows compose the exported
   `DropdownMenuPanel` (the popup, which owns `rows`) with the caller's own trigger. Typed slots have no default, so
   `trigger` is required; the trigger interface needs a `pressed()` callback so a click right after an outside-click close
   is not swallowed.
3. Text inherits from the theme's `root` slot, as CSS text properties do: the resolver folds the root's theme classes
   before the slot's for `Ui.text`, and components pass the root's `ui.root`/`class` before the slot's string.
4. Slint's `line-height-factor` multiplies the font's natural line height (Noto Sans: 1.362 em), not the font size. The
   conversion needs the natural line height per font family as token data (phase 2).
5. Attribute modifiers (`data-[color]:`, `data-[icon-only]:`) and `divide-*` need named states or variants in the spec.
6. Slint names the spec's slots in kebab case (`leading-icon`); the resolver matches names ignoring case and `-`.
   `root` is reserved as an element id and `color` on any component that inherits Rectangle: components do not inherit
   Rectangle, and the root element gets another id that the geometry dump maps to `root`. `close` clashes with
   PopupWindow's `close()` (the spike uses `show-close`).
7. An explicit `min-width`/`min-height` binding replaces the minimum a layout derives from its content; unset sizes must
   bind `max(style, content.min-*)`. Each component repeats ~20 lines to apply a `BoxStyle`: a shared `UiBox`/`UiText`
   element belongs in `ui.slint`.
8. `LayoutAlignment`, `TextWrap`, `TextOverflow` and `TextHorizontalAlignment` are only reachable from Rust through
   `slint::private_unstable_api` (used by `wire_ui!`); safe only while Slint is pinned.

### Phase 1: the spec

**Status (2026-12-10): mostly done.** Steps 1 to 4 and 6 are done: SCHEMA.md is updated, the spec files follow the owner rulings above, and the fold list, mockups, Settings set, Handle and ColorPicker parts are in. Step 5 is done (`components.yaml` and the seed script are removed). Open: the web-only Table props, which the meta extractor does not return yet (see the Table spec).

1. Define the spec format (4.1) and write `SCHEMA.md` sections for it.
2. Seed one spec file per component: web props, slots and emits from the meta extractor; Slint props from the
   interpreter's `ComponentDefinition`; status and notes from `components.yaml`.
3. Reconcile names (section 7) and APIs per component, web vocabulary first. Collect the decisions that need the
   owner into grouped review lists (one list per tier), not one question at a time.
4. Mark platform-only components with reasons (D2).
5. Remove `components.yaml`; the gallery test reads the spec.
6. App audit (4.11): list every component defined in Space, Media, Personal, the `*_ui` packages and rimelight.com,
   with what it renders and where it is used; classify each as Replace, Promote, Shell or Domain; add the Promote ones
   to the spec (and to the tier table below); put the list in the review lists.

Exit: every library component and every promoted app pattern has a spec file; every app component is classified; the
owner has approved the review lists.

### Phase 2: utilities and themes as data

1. Fix the utility subset (4.3) and write `spec/utilities.json`.
2. Move every `*.theme.ts` into the spec `theme` blocks; the web resolver reads them; the web merge rule matches the
   Slint one.
3. Implement the Rust resolver in full and the generated `Ui` global; install it in every app and the gallery.
4. Web lint for `ui`/`class` values; `ui_check` rule for `.slint` literals.
5. Shared app config shape (`ui`, `icons`, `colors`) on both sides.

Exit: the web renders unchanged from spec-driven themes (screenshot diff of the docs site shows no change); the Slint
spikes draw entirely from `Ui`.

**Status (2026-12-10): step 3 (generator half) done.** `node generate.ts` writes `crate/src/ui_data.rs` (the `THEMES` of all 146 spec theme blocks, the state, modifier, scale, colour, tone and conflict-group tables, and the `Pattern` table) and `crate/ui/ui-state.slint` (the shared `UiState`, one bool per state). `node generate.ts --check` covers both. The native resolver, the removal of the hand-ported themes and `UiState`, and the install in the apps are done (phase 2 complete, 2026-12-10).

### Phase 3: generation and conformance

1. Generate web prop types, Slint enums/structs/interfaces/globals, icon tables, locale tables.
2. Conformance tests on both sides (4.9), starting in report mode, so they list every mismatch without failing.
3. Switch each tier's components to failing mode as the tier is migrated (phase 5).
4. Icons (4.5): build the Rimelight Iconify collection from the 15 non-Lucide icons and the brand logos, pin one
   Lucide version, rename the native Lucide copies to their current Lucide names in every consumer, and generate the
   Slint `Icons` global and SVGs from the JSON.
5. Docs bundle (4.10): `generated/docs.json`, generated JSDoc, and the reference blocks with a default component page
   on rimelight.com; remove `ApiDocumentationBlock`, `ComponentShowcaseBlock`, the component metadata tables and their
   endpoints.

Exit: both conformance reports run in CI and match the review lists from phase 1; every component has a generated docs
page.

**Status (2026-12-11): done in report mode.** Generated web types, Slint enums/structs/`Icons`/`UiStrings`/`MenuItem`, the icon collection (Lucide pinned 1.2.163) and `generated/docs.json` are in. Native pins `rimelight_design` at the generator-fix commit; `cargo check` for `rimelight_ui`, `rimelight_ui_kit` and `rimelight_gallery` passes, and `slint_conformance_report` runs in report mode (the probe now compiles with the project file features and skips `tests/` markup). The rimelight.com docs have the reference blocks (Header, Api, Examples, Anatomy, A11y, Guidance, TokenTable, IconBrowser) and a default page per component; `ApiDocumentationBlock`, `ComponentShowcaseBlock`, `api/routes/docs.ts` and the four `component_*` tables are removed. The drop-tables migration is written (`apps/rimelight.com/drizzle/20261211120000_drop_component_metadata`) and not run: CMS migrations are manual. Open: the Loro cross-language fixture still holds an `ApiDocumentationBlock` (regenerate in rimelight-rs); `ComponentExamples` does not render stories live and `ComponentAnatomy` has no diagram or variant matrix until the phase 4 gallery; conformance rules 8 (42) and 11 (11) are known debt; native event renames wait for each tier in phase 5.

**Status (2026-12-13), docs on rimelight.com.** The component reference pages render from the docs bundle: `/company/docs/components/<name>` (a spec name or its slug) and, in the 140 converted CMS entries, the blocks `ComponentApi` (props, slots, events, models; theme and changelog only when asked), `ComponentExamples`, `ComponentAnatomy`. The theme section shows the whole theme object; the changelog reads GitHub commits through `/api/github/changelog`. Still to do:

- **Live examples (needed).** `ComponentExamples` shows the TSX and Slint code of each spec story but renders nothing. D11 says the docs show the web render live with code tabs under it. The old `ComponentShowcaseBlock` demos (hand-written trees with removed props) are gone from the converted pages; their originals are in the backup of the 140 rows. Build: render each story's real web component in the block, from the same story data the gallery uses (move the gallery story renderer, `apps/gallery/src/story.tsx`, into a shared place; the docs block and the gallery both call it).
- **Production CMS conversion (done 2026-12-14).** Merged and deployed (web `main` 52f05869), Neon backup branch `pre-parity-merge-2026-12-13`, then the 140 old component entries (`pages.content`, slugs under `v1/packages/rimelight-ui/components/`) were converted on production (137 pages; the originals of the converted rows are in a local backup file), `drop_component_metadata` was applied (the four tables held 0 rows) and the pages for `app`, `head` and `3d-hover` (no spec component) went to the trash; `drawer`, `password` and `steps` point at Slideover, Input and Stepper. The conversion script was a one-off kept outside the repo.
- **CSP.** The security headers block the server-rendered inline `style` attributes (for example `--rl-header-height` on `<html>`, the header `top`, the scroll-to-top gauge). Move them to classes or allow hashes. Not checked against `main`.
- **Dev server.** `vp dev` for `apps/rimelight.com` stops with `Denied ID /__uno.css?inline` (Vite's file-access check on UnoCSS's virtual stylesheet). Same package versions as `main`; not checked there. The production build and `vp preview` work.
- **Build warning.** Some chunks are over 500 kB; fix by code-splitting, not by raising the limit.

### Phase 4: galleries and parity tooling

1. Story data format and generator; move the existing native stories to it.
2. `apps/gallery` on the web, with Foundations from tokens.
3. wasm build of `rimelight_gallery` and the JS bridge.
4. The Parity view.
5. Capture and compare pipeline (5.5), report mode first.

Exit: any story can be opened side by side in a browser, and the parity report runs on CI.

**Status (2026-12-11).** Step 2 is written, not yet run: `apps/gallery` has the Solid 2 entries (`src/entry-server.tsx`,
`src/entry-client.tsx`), the dev SSR middleware and static prerender (`vite.config.ts`, `scripts/prerender.ts`), the
story renderer (`src/story.tsx`), the frame with URL state (`src/app.tsx`, `src/model.ts`), the props panel from the spec
(`src/props-panel.tsx`), Foundations from `tokens.json` and `icons.json` (`src/foundations.tsx`), and the `/parity`
placeholder (`src/parity.tsx`). It is not installed, built or type-checked: run `pnpm install` at the root, then
`vp dev` in `apps/gallery`. Open: the wasm file names and `/slint/` path are guesses; `forced` states are only recorded
as `data-forced` (no component styles them yet); `text scale` sets the canvas font size, so only rem/em-sized parts grow.

**Status (2026-12-11), step 5, web half.** Written, not run (no install, build or browser yet). `apps/gallery/scripts/parity/`
holds `capture.ts` (Playwright over the prerendered `dist/`, writes `parity-out/web/`), `compare.ts` (geometry 1 px,
colour ΔE, pixelmatch heatmap, raw numbers only with no thresholds, writes `report.json` and `report.html`) and
`shared.ts`. The data shape is `apps/gallery/src/parity-report.ts`, read by the Report tab in `parity.tsx`. Scripts:
`pnpm parity:capture`, `pnpm parity:compare`, `pnpm parity` (build first). Report mode: only harness errors exit 1. The
native capture (`parity-out/slint/`) does not exist yet, so every case reports `missing-native`. Open: `data-part` is set
from `data-slot` (kebab to camel) after hydration in `story.tsx`; the other states (dark, tablet, phone) are not
prerendered, so the markup check runs on the default state only. Prod builds hide Solid's hydration warnings, so the
markup comparison is the hydration signal. Playwright needs `playwright install chromium` once; package versions are
pinned but unverified against the release-age rule.

**Status (2026-12-12), run results.** The web gallery (`apps/gallery`) installs, builds and prerenders 35 pages (`pnpm run build`, exit 0) and `vp check` is clean there. The native gallery compiles with Tier 1 and passes its 21 library tests and 5 catalogue tests; `rimelight_gallery --capture-all <dir> [--story <id>]` writes PNG and geometry JSON per story, variant, theme and viewport (headless modes run on a 64 MB stack thread; the Slint compile of the gallery overflows the 1 MB Windows main stack in a debug build). The wasm bundle builds with `cargo xtask gallery-wasm` (12.8 MB `.wasm` plus glue into `apps/gallery/public/slint`, ignored by git; the library is built as a cdylib by `cargo rustc --crate-type cdylib`, not by Cargo.toml). Not yet run: the bundle in a browser, the Playwright capture (the Chromium download stalled twice on this machine), the compare step and the Parity view with real data.

### Phase 5: migrate components, tier by tier

**Status (2026-12-12): Tier 1 done on native, partly verified on web.** Native: Button (IconButton, ButtonGroup and SegmentedControl folded; FieldGroup built), Link, Icon (function), Badge, Chip (was Tag), Kbd, Avatar, AvatarGroup (was AvatarStack), Separator, Spinner, Skeleton, Progress, Meter, Tooltip, Label follow the spec; `class` and `ui` are public on both platforms with generated `<Name>Ui` structs; internals are private; Tier 1 is in failing mode in `slint_conformance_report` (no mismatches). Popover, Menu and Tooltip own a typed `trigger` slot whose generated context is {focused, hovered, pressed, restoreFocus(), activated()}; overlays open on the press edge and on Enter/Space. Space, Media and Personal compile with Tier 1 and no warnings; `rimelight_ui` UI tests 27 of 27; clippy `-D warnings` clean on rimelight_ui, rimelight_ui_kit, rimelight_gallery, rimelight_shell. Web: Tier 1 spec quirks fixed, `data-part` emitted, Chip is a removable tag on RLButton, Meter implemented, Tooltip has `triggerSlot` and `contentSlot`; `packages/ui` `vp test` has 54 failures, all old conformance debt (rule 8: 45, rule 11: 9) and `vp check` is clean there. Open: native forced states (the gallery cannot force hover or active yet), ContextMenu trigger, Dialog footer `color`, Tier 1 stories for Icon, Meter and Label, native web-conformance failing mode for Tier 1, `apps/rimelight.com` has 3 type errors (Link `localize`, Carousel `items` and `children`).

**Status (2026-12-13), parity compare.** The capture and compare pipeline runs end to end (`apps/gallery`: `pnpm run parity` packs `packages/ui`, builds, captures and compares). The last run: 102 cases, 18 pass. Geometry fails only in Separator (6 cases) and Tooltip (12). The compare (`scripts/parity/compare.ts`) now reads each capture's story-card origin (both JSONs carry `origin`) and offsets its samples by it; x is checked as absolute, as a step from the previous part's left edge, or from its right edge (Slint rounds text widths up); colour takes the best match within 1 px, compares text parts (and the Label and Kbd roots) by the box average grown 2 px with a limit of ΔE 8 (Chrome draws light text on a dark ground about 30% heavier than Slint), and does not sample the centre of a part that has text over it. Decisions of this session: the harness names an inner element `root-inner` as `root`; a helper component named `<Component>Part` and an element named `<name>-instance` stand for that component's parts and nested instances; `-part` names a slot that is also a Slint slot name. Generated stories: rows wrap (Slint has no wrapping layout, so the nodes are placed by bindings, with 3 px of slack for text rounding), layouts in a column stretch, a row of one `w-full` node is a column, and forced-state nodes get an id the native gallery harness finds (hover moves the pointer there, active presses, focus sends Tab). Web: the merge table knows the intent colours (`text-default`, `ring-accented`) and opacity suffixes, so neutral compound variants apply; the Avatar badge and indicator take their own palette. Native: Tooltip draws every part (TooltipPart; an open tooltip draws in place), Meter fills from the `indicator` slot, the Avatar fallback takes the palette tone. Open: Separator and Tooltip geometry, Avatar/AvatarGroup, Link, Spinner, Skeleton and Chip colour (real differences, see parity-out/report.json), Tooltip hover/focus show, the 3 packages/ui test failures about palette literals and an icon name (not checked against an older commit).

**Status (2026-12-13, later): Tier 1 passes the parity compare.** The last run (06:27): 14 stories compared, 14 pass, 96 of 102 cases (the other 6 are Icon, web-only). Geometry, colour and image all pass at the three viewports and both themes. Compare rules added since the entry above: points on an anti-aliased edge (a neighbour more than ΔE 12 away) are skipped; parts that hold text, icons, count bubbles, borders and the Label, Kbd, Skeleton and Spinner roots are compared by the box average (limit ΔE 8 for text); the image score is compared at its stored 3-decimal precision; a web part that is not painted (`visibility: hidden`, `opacity: 0`) is not compared; the axe contrast findings (33 cases) are reported on their own and do not decide pass or fail. Fixed in the components this session: Avatar fallback tone and indicator/badge palette (web), Meter fill, AvatarGroup ring on the count, Chip disabled, Link and Label descenders, Separator dashed/dotted segments and one rule half per position (web), Spinner ring colour and gap, Tooltip parts and bubble padding, Kbd neutral (the web merge table now knows the intent colours), bare Lucide icon names on Slint. Open for the owner: the contrast tokens (white on primary #0d7fff is 3.82:1; dark-mode fills 3.3 to 3.9:1; palette text on dark surfaces 4.3 to 4.4:1), three `packages/ui` test failures about palette literals and an icon name (not checked against an older commit), Tooltip hover and focus show on native, Tier 2 and the stories for Icon.

**Status (2026-12-21).** Work since the 2026-12-13 entry, on the two branches named at the top:

- Done on native and in use by the three apps: Tier 2 Input, Textarea, Select (SelectItem, Slint-only avatar), Checkbox, Switch, Search (a dialog trigger; inline filters are Input with a leading search icon), FormField (was Field); Tier 3 Modal with ModalHeader/Body/Footer, Confirm, Banner, Tree with avatar and detail; Tier 4 Card, Pagination, Breadcrumb, ScrollArea, Empty, Table (TableRow/TableCell parts), DescriptionList parts, List; AvatarGroup tint, active, select. Shared window crates: `rimelight_update_slint`, the shell focus overlay. Media, Space and Personal record lists, role, category, finance and housing tables moved onto the shared List and Table.
- Web side of the same: Button neutral default, Heatmap, file-kind tile tokens, Tree avatar and detail, multiple selection and trailing action.
- Galleries: the web gallery has Foundations, Coverage, API pages and the Parity view; the native gallery has 98 registry entries (the Phase 0 overlay spike story and `rimelight_ui/ui/spike/` were removed today). The rimelight.com `/dev/components` and `/dev/user-interface` pages, `ComponentAuditShell` and the 149 `*.audit.tsx` files were removed today; the gallery is the only place components are exercised, and the public docs stay on the website.
- Spec statuses (181 components): web done 152; Slint done 56, in-progress 28, planned 94, excluded 3. The 28 in-progress and the sample of "done" entries were not re-checked against the code.

Left, in order of the 2026-12-17 scope: (1) native stragglers: Media Files list (`files_page.slint` ColumnTitle and rows), Media `EmptyState` (extend the shared Empty or keep it, owner decision), `FilesDialog`, Personal and Media `SetupWindow`, `#d14343` in the update and setup windows, Table cell slot, Tabs, PageState, the drive grid scroll event; (2) the overlays (Popover, DropdownMenu, Slideover, Toast) still have large conformance mismatch lists; InputMenu, MultiSelect, DatePicker, Slider, ColorPicker and InputNumber still use the old accessible-name and `changed` names; (3) recapture the native images, run the compare for Tiers 2 to 4 and put each tier's conformance and parity in failing mode; (4) re-verify the Slint spec statuses; (5) docs live examples (see the 2026-12-13 docs entry); (6) the owner decisions listed in section 9; (7) phase 6.

Per tier: spec → web change → Slint change → every consumer fixed (rimelight.com, Space, Media, Personal, the `*_ui`
packages) → the app components classified Replace for this tier's components deleted and their uses switched →
stories on both sides → conformance and parity switched to failing for the tier. Promoted app patterns join the tier
of the library component closest to them (the Settings set with tier 5, Handle and DescriptionList with tier 4, the
colour tools and media controls with tier 6). The Shell group (SetupWindow, UpdateWindow, FocusOverlay,
WorkspaceSwitchRow, Tray) moves into `rimelight_shell` with tier 5.

| Tier | Components                                                                                                                                                                                                                                                          |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Button, Icon, Link, Badge, Chip, Kbd, Avatar, AvatarGroup, Separator, Spinner, Skeleton, Progress, Meter, Tooltip, Label                                                                                                                                            |
| 2    | Input, Textarea, InputNumber, InputPin, InputTags, InputDate, InputTime, Select, InputMenu, Checkbox, CheckboxGroup, RadioGroup, Switch, Slider, FormField, Fieldset, FieldGroup, Form, Search                                                                      |
| 3    | Popover, HoverCard, DropdownMenu, ContextMenu, Modal, Confirm, Slideover, Toast/Toaster, Banner, Callout, CommandPalette                                                                                                                                            |
| 4    | Handle, Card, Accordion, Collapsible, Tabs, Table, Tree, Listbox, Pagination, Breadcrumb, NavigationMenu, Stepper, Timeline, Calendar, Empty, Error, ScrollArea, Splitter                                                                                           |
| 5    | Settings set (SettingsModal, SettingsSection, SettingsRow), Layout: Container, Main, Page and its parts, Header, Footer, Sidebar, Dashboard parts, the Slint shell parts (Rail, StatusBar, TabBar, SplitPane, Tray)                                                 |
| 6    | Remaining shared components: charts, colour picker set, file upload, image/video/audio, carousel, marquee, tour, chat set, editor, prose, rating, knob, gamepad, keyboard, QR code, share, user, …                                                                  |
| 7    | Slint-only to web (IconButton, ButtonGroup and SegmentedControl are folded under D9, not tiered): Stat, ActivityFeed, Tile, RecentList, FilterBar, DescriptionList, ViewSwitcher, AttachmentTile, PresenceDot, StatusDot (or merged into a web concept by the spec) |

### Baseline quirks to fix in their tier

In the shipped web, the intended class for each option below never wins. The web resolver and UnoCSS order
same-family utilities by value, so a utility that loses the cascade stays dead, and the baseline looks as recorded.
The shared merge now resolves by later-wins, so each tier must decide the intended look. Tier numbers come from the
table above. "Intended" is the option's own declared class; a tier may instead choose a different look and record it
in the spec.

- Sidebar (tier 5), `collapsible="icon"`: width stays `w-64`, so it never collapses. Intended: collapses to the icon width.
- Image (tier 6), default `fit="cover"`: renders `object-contain`; `cover` and `outside` are dead. Intended: default covers the box; `outside` applies.
- Sidebar (tier 5), `layout="floating"`: height stays `100%` and shadow stays `shadow-sm`. Intended: the floating height and shadow apply.
- Header (tier 5), `fixed`: renders `sticky`. Banner (tier 3), `fixed`: renders `relative`. Intended: `fixed` positions as named.
- Input and Textarea (tier 2), `invalid`: the primary focus ring beats the error ring. Intended: the error ring shows when invalid.
- Input (tier 2), `ghost`: `shadow-none` and `ring-0` are dead. Intended: ghost removes the shadow and ring.
- Empty (tier 4), `ghost`: keeps `p-6`. Intended: ghost drops the padding.
- Empty (tier 4), `xl` title: `font-bold` is dead. Intended: bold title at xl.
- Empty (tier 4), `xl` description: `text-base` is dead. Intended: base text at xl.
- Empty (tier 4), `xs`, `sm`, `xl` padding and gap: dead. Intended: each size's padding and gap apply.
- Stepper (tier 4), `vertical` item: stays a centred column with `gap-3`. Intended: vertical items lay out as declared.
- Stepper (tier 4), `xs` icon: `size-4`. Intended: the xs icon size applies.
- Stepper (tier 4), `xs` and `sm` wrapper margins: dead. Intended: the margins apply.
- Stepper (tier 4), `lg` and `xl` text: stays `text-xs`. Intended: the size's text applies.
- Audio (tier 6), container padding and gap: always `p-5` and `gap-4` for `xs`, `sm`, `md`. Intended: each size's padding and gap.
- Audio (tier 6), `xs` and `sm` `playIcon`: dead. Intended: the play icon size applies.
- Audio (tier 6), vertical artwork: width `100%`, height `auto`. Intended: the vertical artwork size applies.
- BrowserMockup (tier 6), header, controls, dots, navButton, urlIcon sizes below base: dead. Intended: the sizes apply.
- BrowserMockup (tier 6), `urlBar` `lg` and `xl` font sizes: dead. Intended: the font sizes apply.
- Carousel (tier 6), `controls="inside"` offsets: dead. Intended: inside offsets apply.
- Select (tier 2), `ghost` and `link`: `shadow-none` is dead. Intended: ghost and link drop the shadow.
- Select (tier 2), `layout="icon"`: width stays `100%`, radius stays `md`. Intended: icon layout is its own width and radius.
- NavigationMenu (tier 4), `vertical` `text-lg`: dead. Intended: vertical items use `text-lg`.
- NavigationMenu (tier 4), panel padding: stays `p-4`. Intended: the panel padding for each layout applies.
- Compare (tier 6), `solid` and `ghost` `shadow-lg`: dead. Intended: the shadow applies.
- Breadcrumb (tier 4), `active`: `cursor-pointer` beats the state cursor. Intended: the active state's cursor.
- InputRating (tier 6), `readonly`: `cursor-pointer` beats the state cursor. Intended: the readonly cursor.
- Splitter (tier 4), `disabled`: `col-resize` beats the state cursor. Intended: the disabled cursor.
- CheckboxGroup (tier 2), `layout="table"`: `gap-0` is dead. Intended: the table layout's gap.
- PageSection (tier 5), `hasTitle` and `hasDescription`: body margin stays `mt-8`. Intended: the margin for each option.
- Calendar (tier 4), `xs` body spacing: dead. Intended: the spacing applies.
- DropdownMenu (tier 3), `sm` and `xs` sizes: dead. Intended: the sizes apply.
- ContextMenu (tier 3), `sm` and `xs` sizes: dead. Intended: the sizes apply.
- Tabs (tier 4), list `p-0`: dead. Intended: the list padding applies. Vertical trigger stays centred; intended: vertical triggers align to the start.
- DashboardPanel (tier 5), `shrink-0` beats `flex-1`, so it never shrinks. Possibly intended; decide in tier 5.
- ChatMessage (tier 6), `from` string options: never applied. Intended: each `from` value applies its look.

Definition of done for one component:

- [ ] Spec file complete and approved; status `done` on both platforms (or a reasoned exclusion).
- [ ] Same props, slots, events, defaults and controlled values; conformance passes on both sides.
- [ ] Look comes only from the spec theme and tokens; no hard-coded paint on Slint.
- [ ] `ui` and `class` work with the shared utilities on every theme slot.
- [ ] Keyboard and focus behaviour as in the spec, tested on both sides.
- [ ] Built-in strings from the locale table.
- [ ] Stories with the same ids on both sides; geometry parity passes; visual diff under its threshold in light and
      dark, desktop and phone.
- [ ] No app-specific flags; old names and aliases gone; every consumer updated.
- [ ] Every prop, slot and event has a description; `guidance` written; the generated docs page shows the API,
      anatomy, a11y and the examples for both platforms with no hand-written data.
- [ ] Icons are `set:name` names from the shared collections or icon names in the spec.

### Phase 6: close-out

1. Review every platform-only tag.
2. Conformance and parity in failing mode for all components.
3. App rules (4.11) in failing mode: no duplicate library names, no raw paint in app or feature-package markup.
4. A short contributor guide in this README: how to add or change a component (spec first, regenerate, both sides,
   stories, parity).

## 7. Proposed canonical names

Web names win (D1) unless noted. Slint components are renamed and consumers fixed.

| Concept            | Web today                      | Slint today                                           | Canonical                                                                                                       |
| ------------------ | ------------------------------ | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Modal dialog       | Modal                          | Dialog                                                | Modal                                                                                                           |
| Confirm            | Confirm                        | ConfirmDialog                                         | Confirm                                                                                                         |
| Side panel         | Slideover, Drawer              | Sheet                                                 | Slideover (`side`: left, right, top, bottom; Drawer and Sheet folded, 2026-12-10)                               |
| Separator          | Separator                      | Divider                                               | Separator                                                                                                       |
| Menu               | DropdownMenu                   | Menu                                                  | DropdownMenu                                                                                                    |
| Combobox           | InputMenu                      | Combobox, Multiselect                                 | InputMenu (`multiple`)                                                                                          |
| Field              | FormField                      | Field                                                 | FormField                                                                                                       |
| Empty state        | Empty                          | EmptyState                                            | Empty                                                                                                           |
| Error state        | Error                          | ErrorState                                            | Error                                                                                                           |
| Breadcrumbs        | Breadcrumb                     | Breadcrumbs                                           | Breadcrumb                                                                                                      |
| Tag                | Chip / Badge                   | Tag                                                   | Chip (removable; Slint Tag renamed) and Badge (static). A corner overlay is Avatar `indicator`. Tag is deleted. |
| Password           | Password                       | (flag on Input)                                       | Input with `type` password (`revealable`)                                                                       |
| Segmented control  | FieldGroup + Button            | ButtonGroup, SegmentedControl                         | FieldGroup with Buttons using `active` (D9)                                                                     |
| Icon-only button   | Button with `icon`             | IconButton                                            | Button with `icon`, no label, and `tooltip` (D9)                                                                |
| Steps              | Steps                          | (none)                                                | Stepper                                                                                                         |
| Tabs               | Tabs                           | Tabs, ContentTabs                                     | Tabs (variants)                                                                                                 |
| Number input       | InputNumber                    | NumberInput                                           | InputNumber                                                                                                     |
| Date and time      | InputDate, InputTime, Calendar | DatePicker, DateRangePicker, TimePicker, CalendarGrid | InputDate (`range`), InputTime, Calendar                                                                        |
| Tags and PIN entry | InputTags, InputPin            | (none)                                                | InputTags, InputPin (TagsInput and PinInput folded)                                                             |
| Search             | Search                         | SearchField                                           | Search                                                                                                          |
| Scroll area        | ScrollArea                     | ScrollView (scroll-area.slint)                        | ScrollArea                                                                                                      |
| Resizable panels   | Splitter                       | ResizablePanel, SplitPane                             | Splitter                                                                                                        |
| Drag grip          | (Splitter handle)              | Handle, TrimHandle, CanvasHandle                      | Handle (tier 4)                                                                                                 |
| Settings           | (none)                         | SettingsModal, KeyRow, SettingsSection                | SettingsModal, SettingsSection, SettingsRow (tier 5)                                                            |
| Accessible name    | `aria-label`                   | `accessible-name`                                     | `ariaLabel` (2026-12-10)                                                                                        |

## 8. Risks

| Risk                                                      | Mitigation                                                                                                     |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Experimental slot syntax changes in a Slint release       | Slint stays pinned; an upgrade is its own task with a migration of the generated interfaces and the components |
| Runtime utility resolution is too slow on Android or wasm | Measured in phase 0; fallback is build-time generated style functions from the same data                       |
| Text renders differently (line height, hinting)           | Geometry is the pass/fail signal; image diffs use thresholds; text metrics checked in phase 0                  |
| The web theme uses CSS features with no Slint equivalent  | Each one becomes a named state or is marked web-only in `utilities.json`, reviewed per component               |
| Large consumer churn across four apps and six UI packages | One tier at a time; each tier's commit fixes all consumers (D6)                                                |
| Spec and native drift between `rev` bumps                 | Conformance runs against the pinned spec; a bump fails CI until the Slint side matches                         |
| Accessibility gaps in Slint (no link or dialog role)      | Documented per component in the spec; revisited on each Slint upgrade                                          |

## 9. Open questions for the owner

From phase 0 (2026-12-09):

- **Q1. Modal-type overlays and `open`.** Owner (2026-12-09): one unified API on both sides; the web API may change
  to get it (D6). Decide the shape in phase 1. The candidate that works on both: `open` + `update-open` stay (controlled,
  as today on the web); the overlay holds `@children`/`children` only; header, body and footer are exported parts
  (`ModalHeader`, `ModalBody`, `ModalFooter`) the caller places in the content, replacing the web's
  `headerSlot`/`footerSlot`/`bodySlot`/`actionsSlot` props. On Slint the overlay inherits Rectangle with an inline popup
  (controlled `open` works, finding 1); the same rule covers Slideover, Drawer, Confirm, CommandPalette and the
  anchored overlays (4.4).
- **Q2. DropdownMenu custom rows** (finding 2). Owner (2026-12-09): rethink in phase 1, together with Q1, so item
  overlays (DropdownMenu, ContextMenu, Select, InputMenu) and modal overlays follow one composition rule.
- **Q3. Rev bump.** Done 2026-12-09: `rimelight` branch `parity-phase0` pushed; `rimelight-native` `parity-phase0` pins it.

Pending owner decisions on the state vocabulary (to ask one at a time): `danger`, `icon-only` and `loading` as states or variant props; `unchecked` as an explicit attribute rather than the complement of `checked`; the Splitter handle states (`intersecting`, `transitioning`, `cross`, `edge-start`, `edge-end`, handle `active` as `selected`); `today` and `current` for Calendar and navigation; Table `selectable` and `even` rows; Badge and CheckboxGroup position rewrites.

Q1 and Q2 were answered on 2026-12-10: the overlay rule and the item-overlay rule are in the owner decisions above.

Earlier questions were answered on 2026-12-08 (D8 to D15). The tier review lists (phase 1) are collected separately.
