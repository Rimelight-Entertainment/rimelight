# Review: tiers 3 and 4 (phase 1, step 3)

Date: 2026-12-10. Branch `parity-phase0`. Scope: the 31 spec files in `packages/design/spec/components/` for tier 3 (13 overlay, feedback and menu components) and tier 4 (18 layout, data and navigation components). Spec fields reconciled: `description`, `platforms`, `props` (web vocabulary, real types and defaults), `slots`, `events`, `controlled`, `model`, `parts`. `theme`, `aliases`, `seed`, `keyboard`, `a11y` and `strings` are kept as they were. Nothing else in the repo was edited. No cargo was run.

Counts: 280 props (63 web-only, each with a reason per D2; 0 null defaults; 68 typed `string`, all text props). 82 slots, 46 events, 19 item models. Platform status: Slint `done` 7, `in-progress` 17, `planned` 7. Web `done` 29, `in-progress` 2 (CommandPalette and Listbox are stubs).

---

## 1. Overlay composition rule (resolves Q1 and Q2)

Phase 0 facts it rests on:

- **F1.** A component that inherits `PopupWindow` exists only while shown. It cannot drive its own controlled `open`, and `show()` from its `init` recurses.
- **F2.** A named slot cannot sit inside a `PopupWindow` that is a child of another component. So a popup cannot receive `header`, `footer` or `rows` slots from its owner.

Rule, for all overlays (modal family: Modal, Confirm, Slideover (Drawer folded in, 2026-12-10), CommandPalette; anchored family: Popover, HoverCard, DropdownMenu, ContextMenu, and later Select and InputMenu):

1. **Anatomy is the same on both sides.** An overlay is: a `trigger` slot in the page (typed on Slint, context `open` and `toggle()`), a popup, and `@children` as the only content slot inside the popup. On Slint the overlay inherits `Rectangle` and owns `pop := PopupWindow { @children }` (as `dialog.slint` already does). It does not inherit `PopupWindow` (F1).
2. **One state.** `open` is controlled: web `open` + `onUpdateOpen`; Slint `in-out property <bool> open` + `callback update-open(bool)`. Superseded 2026-12-10: `defaultOpen` is removed everywhere; `open` is the one controlled value. Dismissal (Escape, scrim, outside press, close control) asks through `onUpdateOpen` and then sets `open` only when the caller did not bind it.
3. **No slots inside a popup.** Regions of a popup are exported parts the caller places in `@children` (F2). The removed slots are `headerSlot`, `titleSlot`, `descriptionSlot`, `bodySlot`, `footerSlot`, `actionsSlot`, `closeSlot`, `topSlot`, `bottomSlot`, `itemSlot`, `panelSlot`, `panels`, and `triggerLabel`/`label`/`icon` on triggers.
4. **Items from a model.** Menu rows come from an `items` model (`MenuItem`, shared by DropdownMenu and ContextMenu). Per-row callbacks are replaced by `select(value)` and `checkedChange(value, checked)` events on the component. A model cannot hold callbacks on Slint.
5. **Custom rows** are composed, not forwarded: the component exports its popup part (`DropdownMenuPanel`, `ContextMenuPanel` as `MenuPanel`) with `@children`, and its row part (`MenuItemRow`). A caller that needs its own loop puts its own trigger in the page and its rows in `MenuPanel` bound to its own `open`.
6. **Presets** (Confirm; Toast and CommandPalette as data-driven records) may take text props for their fixed anatomy. They have no slots for those regions.
7. **Exceptions.** ContextMenu's `trigger` is the region the pointer opens it on, not an in-page button. Anchored overlays have no scrim. Modal overlays draw their own close control when `dismissible`.

Exact usage, Modal:

Web (Solid):

```tsx
const [open, setOpen] = createSignal(false);
<RLModal
  open={open()}
  onUpdateOpen={setOpen}
  size="md"
  triggerSlot={(ctx) => <RLButton label="Rename" onClick={ctx.toggle} />}
>
  <RLModalHeader title="Rename" description="Choose a new name." />
  <RLModalBody>
    <RLInput value={name()} onInput={setName} />
  </RLModalBody>
  <RLModalFooter>
    <RLButton label="Save" onClick={save} />
  </RLModalFooter>
</RLModal>;
```

Slint (syntax per the phase 0 spike; not compiled here, the phase 3 conformance build checks it):

```slint
Modal {
    open <=> show-rename;          // two-way, or `open: true` once
    size: Size.md;
    trigger << RenameTrigger { }   // declares in property <bool> open; callback toggle();
    ModalHeader { title: "Rename"; description: "Choose a new name."; }
    ModalBody { LineEdit { text <=> name; } }
    ModalFooter { Button { label: "Save"; clicked => { save(); } } }
}
```

Exact usage, DropdownMenu:

Web:

```tsx
<RLDropdownMenu
  items={[
    { label: "Rename", icon: "pencil", value: "rename" },
    { type: "separator" },
    { type: "checkbox", label: "Pinned", value: "pin", checked: pinned() },
  ]}
  onSelect={(value) => run(value)}
  onUpdateChecked={(value, checked) => setPinned(checked)}
  triggerSlot={(ctx) => <RLButton label="Actions" onClick={ctx.toggle} />}
/>
```

Slint (spike `dropdown-menu.slint`; the model maps `value` to the Slint `MenuItem.id`):

```slint
DropdownMenu {
    items: [
        { id: "rename", kind: MenuKind.item, label: "Rename", icon: Icons.pencil },
        { id: "sep", kind: MenuKind.separator },
        { id: "pin", kind: MenuKind.item, label: "Pinned", checked: MenuChecked.on },
    ];
    select(value) => { run(value); }
    trigger << ActionsTrigger { }
}
// Custom rows: the caller puts its own trigger and its own loop of MenuItemRow
// inside DropdownMenuPanel, bound to its own `open`.
```

Open points in this rule are O-1 (approval), O-2 (the web API break), O-4 (shared `MenuItem`) and O-5 (separator rows instead of nested arrays).

---

## 2. Per-component decisions

Format: web status / Slint status, then the decisions taken in the spec. Owner items are marked with their O-number and collected in section 3.

### Tier 3

- **Popover** (done / in-progress). Anchored. Props: `mode` (click, hover, both), `open`, `align`, `side`, `sideOffset`, `aria-label`. Slint panel metrics (`gap`, `content-padding`, `panel-width`, `anchor-*`, `bounds-width`, `bottom-limit`, `content-spacing`) are internals and are dropped in favour of `ui`/`class`. O-3 on `mode`.
- **HoverCard** (done / planned). Anchored. Same panel as Popover. No Slint code yet.
- **DropdownMenu** (done / in-progress). Anchored; spike. Items from `items` (`MenuItem`), events `select` and `onUpdateChecked`, `trigger` required on Slint. Web `label`, `icon`, `children`, `body` (align/side/sideOffset object) become flat props or go. O-2, O-4, O-5. `sideOffset` default 4 is not in the web source; to verify.
- **ContextMenu** (done / done). Region trigger. Keeps `placement`, `align`, `size`, `checkedIcon`, `submenuIcon`, `longPressDelay`. Floating-ui props (`gutter`, `shift`, `overflowPadding`), `preventScroll`, `portal`, `unmountOnHide` and `as` are web-only with reasons. Slots `top`, `bottom`, `children` and `item` (row override) replace the web render maps.
- **Modal** (done / in-progress). Modal family. The Slint `Dialog` is renamed Modal (no alias, 2026-12-10). Props: `size`, `open`, `dismissible`, `backdrop`, `scrollable`, `transition`, `fullscreen`, `role`, `aria-label`. Web-only with reasons: `modal` (native popups are always modal), `lockScroll`, `portal`, `unmountOnHide`, `aria-labelledby`, `aria-describedby`. Parts `ModalHeader`, `ModalBody`, `ModalFooter` replace the four region slots. Events `opened` and `closed` replace the four transition callbacks. O-1, O-2.
- **Confirm** (done / in-progress). Preset of Modal. Keeps `title`, `description`, `actionLabel`, `cancelLabel` (text is its fixed anatomy). `color` (palette, error for destructive) replaces Slint `danger`. Events `confirm` and `cancel`. Slint `ConfirmDialog`.
- **Slideover** (done / in-progress). Edge panel. Slint `Sheet` renamed; `placement` becomes `side`. Slint `size` (sm, md, lg), `child-open` and `back-to-child` are removed: nested sheets are not in the web and go against D6/D7. Width comes from `class`. Uses the Modal parts.
- **Drawer** (folded into Slideover, 2026-12-10; spec deleted). Phone bottom sheet. Same API as Slideover with `side` defaulting to `bottom`. The grabber is a `ui` slot. O-6 on keeping both names.
- **Toast** (done / in-progress). A record (`ToastItem`, shown by Toaster). Keeps `title`, `description`, `color`, `duration`, `dismissible`. `titleSlot`, `descriptionSlot` and `actionsSlot` become `children`. Event `dismissed`. Slint `ToastItem` exported as `Toast`.
- **Toaster** (done / in-progress). Region. Web reads the toast store (`addToast`/`removeToast`); Slint `ToastStack` takes the model. `dismiss(id)` event. O-7 on the web taking a `toasts` prop.
- **Banner** (done / done). Page strip, dismissible. `actions` is an `ActionButton` model with `action(value)` events. Placement props (`sticky`, `fixed`, `hideOnScroll`, `stackIndex`, `contain`) are web-only and belong to the app shell. Link attributes (`external`, `rel`, `active`) are web-only until Slint has a link role (a11y gap). Slots `leading`, `trailing`, `actions`, `close`, children.
- **Callout** (done / planned). Inline notice, not a strip. `variant` (solid, outline, soft, subtle) and `orientation` kept. `open` default true with `onUpdateOpen`. Slots `icon`, `header`, `close`, children. Slint: none; build from the Banner parts.
- **CommandPalette** (in-progress / planned). Web is a stub (theme only). The spec proposes an API: `open`, `query` (controlled with `onUpdateQuery`), `placeholder`, `emptyText`, `items` (`CommandItem`), event `select`. The seed says Slint `done`, but no `CommandPalette` exists in `rimelight_ui/ui/components` or `ui/spike`. O-8.

### Tier 4

- **Card** (done / in-progress). Non-overlay, so named slots stay: `header`, `media`, children, `footer`, `overlay`. `titleSlot`, `descriptionSlot` and `bodySlot` go. `variant` mapping to Slint `CardSurface` (raised, sunken) to verify. Link attributes and ARIA ids are web-only.
- **Accordion** (done / in-progress). Items from `AccordionItem`. `value` is a list, with the single/multiple mode as `type`. Web `summary` (a one-item form) is removed, and Collapsible covers that case. Slots `leading`, `trailing`, `body`, each with item context. O-9.
- **Collapsible** (done / planned). Same behaviour as one Accordion item. No Slint code. O-10.
- **Tabs** (done / in-progress). Items from `TabItem`. Web `body` becomes `panels`. `variant` values to be taken from `tabs.theme.ts` (the spec says `string` for now). Slint: `content-tabs.slint` exports `Tabs`, `tabs.slint` has `TabStrip`. Closable, draggable, pinned and context-menu tabs are native tab-bar features; they belong to the tier 5 TabBar, not to Tabs. O-11.
- **Table** (done / in-progress). Shared core: columns, rows, caption, sorting, selection, sticky, loading, empty, search, virtualize, and the `cell` slot. The web has about 60 more props (grouping, pinning, resizing, reordering, editing, export, column visibility, pagination, imperative `onApi`). Ten of them are listed as deferred web-only. The rest are not in the spec yet. O-12.
- **Tree** (done / in-progress). Nested `TreeItem` model; Slint flattens (Slint structs cannot recurse). `value` and `expanded` are controlled. `itemAttrs` and `itemClass` are web-only. Slots `item` and `after` (children).
- **Listbox** (in-progress / in-progress). Web stub. Slint `List` is virtualised, with keyboard and multi-select. Proposed API: `items` (`ListItem`), `value` as a list, `multiple`, `onUpdateValue`, `activate`. O-13.
- **Pagination** (done / done). `page` controlled with `onUpdatePage`; `total` becomes `totalPages`. Simplest entry.
- **Breadcrumb** (done / done). Slint `Breadcrumbs` renamed. Items from `BreadcrumbItem` (was `[string]`). `labelKey` and `itemAttrs` are web-only. Slots `item`, `itemLeading`, `itemLabel`, `itemTrailing`, `separator`, and event `select(index)`.
- **NavigationMenu** (done / planned). Web `panels` (render map) becomes one `panel` slot keyed by the item's `panel` field. `localize` is web-only. O-14.
- **Stepper** (done / done). Items from `StepItem`. `value` controlled with `onUpdateValue`; events `next` and `prev`. Slots `indicator` and `wrapper`. Slint `current` (index) becomes `value` (string).
- **Steps** (folded into Stepper, 2026-12-10; spec deleted). Web: a list container with a size and children, and no step part. Overlaps Stepper. O-15.
- **Timeline** (done / done). Items from `TimelineItem`. `value` says which entries are complete (not controlled). Slots `indicator`, `wrapper`, `date`, `title`, `description`.
- **Calendar** (done / in-progress). Slint `CalendarGrid` renamed. Core: `type`, `value` and `rangeEnd` (controlled), `placeholder`, `range`, `multiple`, min and max, `disabledDates` and `unavailableDates` as date lists, `locale`, `weekdayFormat`, the month and year controls, and the day slot. About 30 web props are not listed (render maps, function-based availability and navigation); `prevPage` and `nextPage` are web-only. O-16.
- **Empty** (done / in-progress). Slint `EmptyState` renamed. `actions` as the shared `ActionButton` model (was one `action-label`). `compact` removed (density is `ui`). `loading` and `loadingIcon` are kept from the web.
- **Error** (done / in-progress). Slint `ErrorState` renamed. Takes `status`, `details` and `actions` as values. The web's `error` object is web-only; the web reads status and details from it. `hasDetails` is removed; `details` is the one field. The web default action ("Go home") does not fit a value default; the spec default is none.
- **ScrollArea** (done / done). `orientation`, `height` (0 fills the parent), `scrollHideDelay`, `ariaLabel`. Slint `forced-state` is not in the spec (see O-17).
- **Splitter** (done / in-progress). Panels from `SplitterPanel`, with sizes as `lengthOrPercent` (a new type, see O-18). Events `onUpdateValue`, `resizeStart`, `resizeEnd`, `collapse`, `expand`. Slint `ResizablePanel` covers one edge; the shell's two-pane `SplitPane` is the same feature and merges here. O-18 and the tier 5 hand-off.

---

## 3. Owner decisions (grouped, with a recommendation each)

### A. Overlays (tier 3)

- **O-1. Approve the overlay rule (section 1).** Recommendation: approve. It is the only rule that works with F1 and F2 and gives both sides the same usage.
- **O-2. Remove the slot and trigger-label props from overlays** (`headerSlot`, `titleSlot`, `descriptionSlot`, `bodySlot`, `footerSlot`, `actionsSlot`, `closeSlot`, `topSlot`, `bottomSlot`, `itemSlot`, `triggerLabel`, `triggerSlot` becomes `trigger`). This is a breaking web change; the callers are in rimelight.com and the apps. Recommendation: remove them in the same commit as the consumer change (D6). The consumer count is not measured yet.
- **O-3. Popover `mode`** (click, hover, both). Slint has click only. Recommendation: keep `mode` on the web, make hover a HoverCard concern, and default Popover to `click` on both sides.
- **O-4. One `MenuItem` model** for DropdownMenu and ContextMenu, with `type` (item, link, checkbox, radio, label, separator, group) and `children` for submenus. Slint structs cannot recurse, so submenus use a flat list with a parent id, as `menu.slint` already does. Recommendation: adopt, and use the same `MenuItemRow` part for Menu, DropdownMenu and ContextMenu.
- **O-5. Separators and labels as rows, not nested arrays.** The web `items` accepts `DropdownMenuItem[][]` (groups). Recommendation: flat rows with separator rows; the web groups go away.
- **O-6. Drawer and Slideover.** Web has both. Slint would have Drawer as Slideover with `side` bottom and a grabber. Resolved 2026-12-10: one component, Slideover, with `side`. Earlier recommendation: keep both names (web vocabulary, D2), implement Drawer on Slint as an inheriting component. Or merge into Slideover with a `grabber` prop; that is the owner's call.
- **O-7. Toaster source.** Web: store only. Slint: model only. Recommendation: the Toaster takes a `toasts` model on both sides; the web store is a helper that writes the model. No compatibility layer: the store is the default source of the same prop, not a second API.
- **O-8. CommandPalette.** The web is a stub and the Slint component is not in the repo, though the seed says done. Recommendation: accept the proposed API in the spec, build it on both sides in one tier-3 pass, and correct the seed status.

### B. Tier 4 API choices

- **O-9. Accordion `value` as a list** (the web's string-or-array form goes). Recommendation: list on both sides.
- **O-10. Collapsible.** Keep as its own component or fold into Accordion. Recommendation: keep; it is common enough and the web has it.
- **O-11. Native tab features.** Pinned, closable, draggable and context-menu tabs in Slint `TabStrip` are not in the web Tabs. Recommendation: move them to the tier 5 TabBar; Tabs stays the web API.
- **O-12. Table scope.** About 60 web props, of which 10 are listed as deferred. Superseded 2026-12-10: all of them stay in the spec with Slint status planned, and the deferred wording is gone. Recommendation: ship the shared core (columns, rows, sorting, selection, empty, loading, search, virtualize, cell slot, row actions through `MenuItem`) in tier 4 and move the rest to a separate Table phase with its own decisions. This needs a yes from the owner.
- **O-13. Listbox.** Rename Slint `List` to Listbox and build the web component. Recommendation: yes.
- **O-14. NavigationMenu `panels`.** One `panel` slot keyed by the item's `panel` field, instead of the web render map. Recommendation: yes.
- **O-15. Steps.** Fold into Stepper (its `size` and orientation are Stepper's). Resolved 2026-12-10: folded into Stepper (owner ruling 4).
- **O-16. Calendar function props.** `isDateDisabled` and friends become `disabledDates` and `unavailableDates` (dates, on both sides). Function props stay web-only only for `prevPage` and `nextPage`. Recommendation: yes; the owner confirms the shape of the range value.

### C. Cross-cutting

- **O-17. `forced-state`.** Slint components (Table, Tree, ScrollArea, ResizablePanel) take `forced-state` as a public property for the gallery. It is not in the spec. Recommendation: the gallery sets the state on a Ui-level test hook, not through each component's API.
- **O-18. A new spec type `lengthOrPercent`** for Splitter sizes (px number or `NN%`). It needs a row in the SCHEMA type table and a generator rule. Recommendation: add it; Splitter is the only user for now.

---

## 4. Not decided here

- Slint syntax in section 1 follows the phase 0 spike and is not compiled. The phase 3 conformance build is the check.
- `sideOffset` default 4 (DropdownMenu, Popover) and `Tabs.variant` values are unverified against the web sources.
- `Card.variant` to CardSurface mapping, and `NavigationMenu.orientation`, need a check against their theme files.
- Slint Banner and Callout tones and palettes use the `color` palette on the web; the tone mapping is in the Banner spec description.
