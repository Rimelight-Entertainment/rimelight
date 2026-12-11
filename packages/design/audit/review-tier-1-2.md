# Phase 1 step 3 review: tiers 1 and 2

Scope: the 35 component specs in tiers 1 and 2 of the phase 5 table (README section 6). Files reconciled in place under `packages/design/spec/components/`. Nothing else was edited. Status: draft for owner review, not approved.

## 1. Counts

| Measure                                         | Result                                                                                                              |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Spec files reconciled                           | 35 (tier 1: 15, tier 2: 20)                                                                                         |
| Props before, from the seed                     | 303                                                                                                                 |
| Props after                                     | 286                                                                                                                 |
| Seed entries dropped                            | 123 (web HTML attributes, `on*` handlers, `ref`, `default*`, Slint-only flags, aliases)                             |
| `tsType` fallbacks resolved to a real spec type | all (0 `tsType` left; 0 props typed `string` by fallback)                                                           |
| Props with `null` default                       | 0 (every prop has a default)                                                                                        |
| Props with a description                        | all (Input's 5 missing ones filled)                                                                                 |
| Enum props                                      | 31                                                                                                                  |
| Events                                          | 37 (each with args)                                                                                                 |
| Controlled values                               | 19 (prop + change event + default)                                                                                  |
| Slots                                           | 31                                                                                                                  |
| Item models (`model`)                           | 8                                                                                                                   |
| Platform-only props (`platforms` + `reason`)    | 5: `Button.loadingAuto`, `Button.localize`, `Link.localize`, `Input.autocomplete`, `Search.endpoint`                |
| `excluded` set                                  | 0. No tier 1 or 2 component is truly platform-only; the Slint-only pieces are either folded or renamed (section 4). |

Not done in this step (listed in section 6): theme block keys, Slint renames, consumers, `guidance`, the generated docs check.

## 2. Method and limits

- Types, defaults and events were taken from the seed `tsType`/`default` values, checked against the web source (`packages/ui/src/components/<name>/RL*.tsx`, including the `??` defaults and handler names). Several web components (Kbd, Spinner, Meter, Label, Fieldset, Form, FieldGroup, Password) are pass-through wrappers with no props of their own; their meta props were HTML attributes and were dropped.
- Slint APIs were taken from the public `in`/`in-out`/`callback` declarations in `rimelight-native-parity/packages/ui/rimelight_ui/ui/components/*.slint`. Helpers and private properties were not reviewed line by line.
- Decisions were applied by a script (`/tmp`, outside the repo) from one decision table. The seed `seed` block (old notes, Slint prop names) is kept as history.
- Theme blocks were not touched (section 6).

## 3. Per-component decisions

Format: props after (seed count) | events | controlled | decisions. "Owner" marks items that need the owner (section 5).

### Tier 1

| Component   | Props (seed) | Events         | Controlled | Decisions                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------- | ------------ | -------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button      | 28 (33)      | click, keyDown | none       | Folds IconButton (D9): `icon` with no label is icon-only, `tooltip` added. `leading`/`trailing` flags and `icon` position removed; use `leadingIcon`/`trailingIcon`. `checkable`/`selected` become `active` (D9). `activeClass`/`inactiveClass` dropped (D5). Legacy `primary`/`secondary`/`danger` values removed (D6). `enabled` becomes `disabled`. `aria-label` becomes `ariaLabel`. `loadingAuto` and `localize` are web-only. Owner: 3, 4, 17. |
| Icon        | 2 (1)        | none           | none       | `name` required, `size` added. Owner: none.                                                                                                                                                                                                                                                                                                                                                                                                          |
| Link        | 13 (15)      | click          | none       | `text` becomes `label`. Added `active`, `disabled`, `current`. `on-sidebar` removed (D7). `localize` web-only.                                                                                                                                                                                                                                                                                                                                       |
| Badge       | 8 (6)        | none           | none       | Static label only. Slint `count`/`max` removed (owner 22). `dot` moves to StatusDot (tier 7).                                                                                                                                                                                                                                                                                                                                                        |
| Chip        | 7 (2)        | none           | none       | Superseded 2026-12-10: Chip is the removable tag (Slint Tag renamed); the web corner overlay moved to Avatar `indicator`.                                                                                                                                                                                                                                                                                                                            |
| Kbd         | 3 (0)        | none           | none       | Variant, colour, size from the theme. Keys are children; Slint `keys` list replaced (owner 18).                                                                                                                                                                                                                                                                                                                                                      |
| Avatar      | 12 (20)      | none           | none       | HTML image attributes dropped (`srcset`, `sizes`, `height`, `width`, `crossorigin`, `decoding`, `referrerpolicy`, `usemap`, `imgProps`, `loading`). `initials` becomes `text`. Superseded 2026-12-10: `chip` and `chipPosition` are replaced by `indicator`. Badge kept as strings/booleans, not objects. Owner: 16.                                                                                                                                 |
| AvatarGroup | 4 (2)        | none           | none       | `items` is a model (`AvatarItem`). `max` 0 means all (Slint default 4 changes; owner 21).                                                                                                                                                                                                                                                                                                                                                            |
| Separator   | 9 (4)        | none           | none       | Slint `Divider` renamed to Separator (README section 7). `position` and `type` from the theme. `on-sidebar` removed (D7).                                                                                                                                                                                                                                                                                                                            |
| Spinner     | 2 (0)        | none           | none       | `size` and `color` only. Slint `running` and `ink` removed or mapped to `color` (D7).                                                                                                                                                                                                                                                                                                                                                                |
| Skeleton    | 3 (2)        | none           | none       | Slint `line` shape renamed to `rounded`. `pulse` replaced by the web shimmer (owner 20).                                                                                                                                                                                                                                                                                                                                                             |
| Progress    | 5 (2)        | none           | none       | `indeterminate` added to both sides (Slint already has it). `tone` replaced by `color`. Owner: 11.                                                                                                                                                                                                                                                                                                                                                   |
| Meter       | 4 (0)        | none           | none       | Web has no props. Spec defines native meter values (`value`, `min`, `max`, `color`). Owner: 10.                                                                                                                                                                                                                                                                                                                                                      |
| Tooltip     | 4 (5)        | openChange     | open       | `body` kept (web vocabulary; Slint `text` renamed). `defaultOpen` removed (single in-out `open`, README 4.1). `shortcut` added (Slint). Slots `trigger` and `body`. Owner: 12.                                                                                                                                                                                                                                                                       |
| Label       | 2 (1)        | none           | none       | `for` kept; `size` added. There is no Slint file for Label yet; its Slint status stays planned.                                                                                                                                                                                                                                                                                                                                                      |

### Tier 2

| Component     | Props (seed) | Events                           | Controlled      | Decisions                                                                                                                                                                                                                                                          |
| ------------- | ------------ | -------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Input         | 15 (17)      | valueChange, submit, focus, blur | value           | `type` keeps text/password/email/number/search/tel/url; `date` and `datetime-local` removed (InputDate, InputTime). `read-only` becomes `readonly`. `clearable` added (Slint). `trailing-addon` (Slint) not carried. Strings: clear, show/hide password. Owner: 9. |
| Textarea      | 13 (17)      | valueChange, submit, cancel      | value           | `defaultValue` removed (owner 8). `rows` default 4 (web) kept, Slint default 3 changes. `maxRows` (Slint) added. `submitOnEnter` (Slint) added.                                                                                                                    |
| InputNumber   | 12 (19)      | valueChange, blur, focus         | value           | `value` default 0. `min`/`max` defaults use the Slint bounds (owner 6). `defaultValue` removed.                                                                                                                                                                    |
| Password      | 9 (0)        | valueChange, submit              | value           | Thin wrapper on web. Folded into Input (2026-12-10, owner 5); spec file deleted.                                                                                                                                                                                   |
| InputPin      | 8 (15)       | valueChange, complete            | value           | `defaultValue` removed. Event `onComplete` becomes `complete`.                                                                                                                                                                                                     |
| InputTags     | 6 (6)        | add, itemsChange                 | items           | `items` is a model (`TagItem`); string entries removed (owner 23). `hasInput` kept (controls the entry field).                                                                                                                                                     |
| InputDate     | 13 (20)      | valueChange, valueEndChange      | value, valueEnd | `range` added (README 7: DateRangePicker folds in). `step` removed (no date meaning). `defaultValue` removed. Calendar popup belongs to Calendar (tier 4).                                                                                                         |
| InputTime     | 11 (17)      | valueChange                      | value           | `step` removed. Slint hour/minute floats replaced by `HH:MM` string (Slint change).                                                                                                                                                                                |
| Select        | 13 (17)      | valueChange, openChange          | value           | Single choice. `multiple` removed (InputMenu takes it, owner 7). `id` and `defaultValue` removed. `clearable` (Slint) not carried; the web has no clear action on Select. Model `SelectItem`.                                                                      |
| InputMenu     | 9 (11)       | valueChange, queryChange         | value, query    | `multiple` added (README 7). `items` is a model. `query` controlled (Slint `changed`). Owner: 7.                                                                                                                                                                   |
| Checkbox      | 17 (29)      | checkedChange                    | checked         | `checked` becomes tri-state enum (owner 2). `defaultChecked`, `indeterminate`, `onChange`, `onUpdateChecked` removed. HTML form attributes removed. `invalid` added (Slint). `aria-label` becomes `ariaLabel`.                                                     |
| CheckboxGroup | 13 (0)       | valueChange                      | value           | `items` is a model. Key remapping (`valueKey`, `labelKey`, `descriptionKey`) removed. `max` 0 means no limit. Seed had no props (meta missed it).                                                                                                                  |
| RadioGroup    | 8 (10)       | valueChange                      | value           | `items` is a model. Empty string means nothing selected (web `null`). `defaultValue` and `aria-*` removed.                                                                                                                                                         |
| Switch        | 9 (8)        | checkedChange                    | checked         | `label`, `description`, `labelPosition` added (Slint SwitchRow folds in, owner 14). `defaultChecked` removed. `value` removed.                                                                                                                                     |
| Slider        | 11 (12)      | valueChange, valueCommit         | value           | `showValue`, `valueSuffix` (Slint) added. Slint range slider not carried (owner 13). `defaultValue` removed. `released` renamed `valueCommit`.                                                                                                                     |
| FormField     | 5 (5)        | none                             | none            | `id` removed (generated). Slint `help` renamed to `description`. `error` replaces description while set. Slots `children`, `hint`.                                                                                                                                 |
| Fieldset      | 2 (0)        | none                             | none            | Seed had no props (meta missed them). `label` and `disabled` added.                                                                                                                                                                                                |
| FieldGroup    | 2 (0)        | none                             | none            | Folds ButtonGroup and SegmentedControl (D9). `orientation` drives the attached-edge styling on child Buttons. Slots `leading`, `trailing`.                                                                                                                         |
| Form          | 0 (1)        | submit                           | none            | `onSubmit` replaced by `submit` event with a `FormValue` list.                                                                                                                                                                                                     |
| Search        | 4 (6)        | queryChange, select, openChange  | open            | `endpoint` is web-only; `results` (model `SearchResult`) is canonical. `messages` removed (locale strings). Owner: 15.                                                                                                                                             |

## 4. Slint-only and web-only items

Slint-only items with a decision in this file (no spec file says "Slint only", because none is platform-only):

- `on-sidebar`, `ghost-toggle` (D7): dropped from every tier 1 and 2 component.
- `forced-state` (Button, Link, Tag, Input, Textarea, Select, Checkbox, RadioGroup, Search): test hooks, not API. Not in the spec. The gallery should drive states through the component's own state, not a prop. Recommend the Slint side moves these to a test-only harness (owner 19).
- `grouped`, `square`, `square-corners`, `divider`, `elide`, `bold`, `full-width`, `selected`, `checkable`: replaced by `shape`, `block`, `active`, or dropped; see the per-component notes.
- `SwitchRow` (folds into Switch) and `Divider` (renamed Separator): see owner 14 and section 3.

Web-only items kept with a reason (`platforms: ["web"]`): `Button.loadingAuto`, `Button.localize`, `Link.localize`, `Input.autocomplete`, `Search.endpoint`.

Web-only items removed: `ref`, `as`, `id`, `name`-less HTML attributes, `autofocus`, `form*` attributes, `defaultValue`/`defaultChecked`/`defaultOpen` (controlled pattern covers them), `aria-describedby`/`aria-labelledby` (one `ariaLabel`).

## 5. Owner decisions (grouped, with a recommendation)

Ordered by impact. Recommendation first.

### API shape (web API changes)

1. **Chip: overlay bubble or removable tag.** Web Chip is a corner bubble on Avatar/Button; Slint Tag is a removable label. README section 7 says "Chip (removable) or Badge (static)". Recommend: Chip is the removable tag (Slint Tag's job) and the overlay bubble becomes Avatar `badge`/`chip` only. This changes the web Chip API and the Avatar `chip` prop.
2. **Checkbox check state.** `checked` becomes `unchecked | checked | indeterminate` (web `boolean | "indeterminate"` today). Recommend yes: one prop, one event (`onUpdateChecked`), no `indeterminate` duplicate. Web consumers that pass booleans must change.
3. **Button icons.** Recommend: `icon` is the icon-only glyph; labelled buttons use `leadingIcon`/`trailingIcon`; `leading`/`trailing` flags and the icon-position logic go away. Also drop `activeClass`/`inactiveClass` in favour of `ui`/`class` strings (D5). Note: `active` colour and variant default to `primary` and `solid`, because the spec cannot express "inherit".
4. **Accessible name.** Recommend `ariaLabel` (camelCase) across all components, mapped to `aria-label` on the web and `accessible-name` in Slint. Alternative: keep `aria-label` as a written attribute. Either way, one name on both sides.
5. **Password.** Recommend fold into Input with `type="password"` and a `revealable` prop. Password is then not a component. Affects the tier list (tier 2 loses a row).
6. **InputNumber empty state and bounds.** Web `value` can be undefined; the spec has no "empty" number. Recommend: keep `value` default 0 and accept that empty cannot be represented, or add an `empty` flag. Bounds default to the Slint values (`-1000000`/`1000000`); recommend the web also clamp at those values, or add a `null` bound type.
7. **Multiple selection.** InputMenu `multiple` makes `value` an array. The spec type system has no union, so `value` is `string` today. Recommend add a `[string]` form for `multiple` (a second type or a `valueList` prop), and remove `Select.multiple` (done here).
8. **`defaultValue` removal.** Dropped from Input, Textarea, InputNumber, InputPin, InputDate, InputTime, Select, InputMenu, RadioGroup, Slider, Switch, Checkbox. Recommend yes: one controlled `value` plus `onUpdateValue` covers uncontrolled use on both sides (README 4.1). Web uncontrolled callers must pass the value (or hold it in a signal).
9. **Input types.** `date` and `datetime-local` removed from `Input.type`. Recommend yes (InputDate and InputTime own dates).
10. **Meter.** Web Meter has no props. Recommend implement web Meter with `value`/`min`/`max`/`color` (native meter semantics) rather than fold it into Progress.
11. **Progress `indeterminate`.** Added to the web. Recommend yes (Slint already has it).
12. **Tooltip `shortcut`.** Added to the web (Slint has it). Recommend yes.
13. **Slider range.** Slint's two-thumb range (`range-start`, `range-end`, `show-range`, `on-stage`, `controlled`) has no web equivalent. Recommend drop it from Slint, or add a `value` array to the web. Slint `on-stage` needs its own check against D7.
14. **Switch and SwitchRow.** Recommend SwitchRow folds into Switch (`label`, `description`, `labelPosition`). Slint-only helper removed.

### Behaviour and naming

15. **Search results source.** Recommend `results` (model `SearchResult`) shared; the web fills it from `endpoint`, native fills it from `onUpdateQuery`. `endpoint` stays web-only.
16. **Avatar chip and badge.** Superseded 2026-12-10: `chip` is replaced by `indicator`. Earlier recommendation: `badge` text and `chip` boolean stay as the shared API; the web `chip`/`badge` object forms are removed.
17. **Button `avatar`.** Web accepts an object. Recommend string URL only (Slint has `image`, not an object).
18. **Kbd keys.** Recommend children (text nodes) instead of a Slint `keys` list.
19. **`forced-state` and test hooks.** Recommend removing them from the component API and moving state control into the gallery harness.
20. **Skeleton.** Slint `line` shape becomes `rounded`. Slint `pulse` vs web shimmer: recommend the shimmer, always on.
21. **AvatarGroup `max`.** Recommend 0 = all (web). Slint default 4 changes.
22. **Badge numeric count.** Recommend text label only; overflow formatting ("99+") is the caller's job. Slint `dot` moves to StatusDot (tier 7).
23. **InputTags string items.** Recommend object items only (`TagItem`). Strings removed.

### Scope and structure

24. **Spec files outside these tiers.** IconButton, ButtonGroup and SegmentedControl spec files still exist and fold into Button and FieldGroup (D9). Superseded 2026-12-10: the three files are deleted. Not edited here (outside tiers 1 and 2). Recommend delete them at their tier 7 step after consumers move.
25. **Implicit `ui` and `class`.** Every web component takes `ui` and `class` (D5) through the theme setup. They are not listed per component. Recommend: the generator adds them to every component, so the spec lists only real props.

## 6. Not done in this step (follow-ups)

- **Theme blocks.** Not edited. Known mismatches: Superseded 2026-12-10: Checkbox theme variant `checked` now uses `unchecked|checked|indeterminate`; Switch keeps `true|false` (it has no indeterminate state); Checkbox theme `layout` has `card` only; Button theme uses `variant` keys that now match. Each theme key must match a prop name; check during the tier 1 and 2 build.
- **`guidance`.** The definition of done asks for it per component. Not written.
- **Slint renames.** Every Slint rename in section 3 (`text` to `label`, `enabled` to `disabled` with inverted sense, `full-width` to `block`, `initials` to `text`, `checkable` to `active`, `help` to `description`, `Divider` to `Separator`, `Tag` to `Chip` per owner 1, `keys` to children, `changed` to `onUpdateValue`/`onUpdateQuery`, `released` to `valueCommit`) is Slint work in the native repo, not this step.
- **Consumers.** The web and Slint consumers of every dropped prop and renamed event must be fixed in the same change (D6). Not done.
- **Stories and conformance.** The stories with the same ids on both sides are not updated.
- **Slint `platforms` status.** Left as seeded (planned/done). Several tier 2 Slint entries are planned because the Slint file is missing (CheckboxGroup, Fieldset, FieldGroup, InputPin, InputTags, InputDate, InputTime, Password).
- **Commit.** The commit message attribution in the task says Sonnet 5.5; the attribution in force for this session is Claude Haiku 5.5. The commit uses Haiku 5.5.
