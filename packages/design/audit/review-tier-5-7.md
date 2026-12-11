# Review: tiers 5, 6, 7 and unlisted components (phase 1 steps 3-4)

Scope: the 126 spec files in `spec/components/` that are not in tier rows 1-4 of the README phase 5 table.
Tiers 1-4 files were not touched. Every file in scope now has `tier` and `category`.

## Counts

| Tier | Files | Notes                                                                                                                                                |
| ---- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | 9     | Tag, IconButton, CopyMarkdown, FloatingAction, ScrollToTop, SpeedDial, AvatarStack, ProgressRing, Shortcuts                                          |
| 2    | 10    | Date, DatePicker, DateRangePicker, TimePicker, TagsInput, PinInput, LocaleSelector, ThemeSelector, ButtonGroup, SegmentedControl                     |
| 3    | 3     | ShortcutsDialog, SearchDialog, MoreDrawer                                                                                                            |
| 4    | 10    | LinkGroup, TableOfContents, PrevNext, Dock, List, Spoiler, TabStrip, PageState, ErrorBoundary, Placeholder                                           |
| 5    | 35    | Layout, page parts, shell (Header, Footer, Sidebar, Rail, StatusBar, TabBar, Toolbar, SignInScreen, AccountMenu), Dashboard parts                    |
| 6    | 47    | Charts, colour set, FileUpload/AttachmentGrid, media, chat set, editor, marketing, Share, QrCode, User, Tour, Marquee                                |
| 7    | 12    | Slint-only: Stat, ActivityFeed, Tile, RecentList, FilterBar, DescriptionList, ViewSwitcher, FileTile, PresenceDot, StatusDot, ActionRow, QuickAction |

Platform-only marks (`excluded`): 5 (see the list at the end). Superseded 2026-12-10: the three mockups are not excluded, so 2 remain (RouteAnnouncer and ErrorBoundary).

Props: 403 props across the 126 files. 108 of them keep type `string` with the raw TypeScript type in `tsType`
(object types, `Omit<...>`, unions of primitives, model types). These need a type decision per component.

## What the reconciliation did

- Props, types, defaults and descriptions were read from the web source (`packages/ui/src/components/<dir>/*.ts(x)`
  props types with their JSDoc `@default` tags). Theme variants (`variant`, `size`, `color`, `orientation`) became enum
  or palette/size props with the theme's default.
- `on*` function props became `events` with args. Slot-typed props (`*Slot`, `JSX.Element`) became `slots`.
- Value props with a companion change event became `controlled`, with the event renamed `update<Prop>`
  (README 4.1 naming).
- Categories were filled where the spec had none (35 files).
- No names were changed. Folds (section 7, D9) are recorded as decisions below, not applied.

## Tier 5 (layout and shell)

Decided:

- Page and its parts (Container, Main, Page, PageHeader, PageBody, PageAside, PageSection), Section, Surround,
  StickySurface, AspectRatio, Grid, LayoutGrid: category layout, parity kept.
- Header, Footer, Sidebar, Toolbar and the Dashboard parts: category shell or layout, parity kept.
- Slint shell parts (Rail, StatusBar, TabBar) and page templates (ListPage, BoardPage, DetailPage; 2026-12-10: not library components, spec files deleted), SignInScreen,
  AccountMenu: web `planned`, parity kept (they are not platform-only).

Owner:

1. Dashboard* (10 files): web-only today, no Slint twin. Recommendation: keep parity (Slint `planned`). Confirm the
   Dashboard names stay (no canonical name in section 7).
2. Page/ListPage/BoardPage/DetailPage: four page-level layouts. Superseded 2026-12-10: not library components; their spec files are deleted. Earlier recommendation: keep, and decide if the Slint
   templates are library parts or stay in `rimelight_shell`. The README shell group says tier 5.
3. Footer and Header have no zero-prop problem but Header has 6 props and Sidebar 7. Confirm the slot names
   (`leading`, `trailing`, ...) before the Slint side is built.

## Tier 6 (shared remaining)

Decided:

- Chat set (Chat, ChatMessage, ChatMessages, ChatPalette, ChatPrompt, ChatPromptSubmit, ChatReasoning, ChatShimmer,
  ChatTool): web done, Slint `planned`. Kept because a chat UI has native meaning.
- Colour set (ColorArea, ColorField, ColorPicker, ColorSlider), FileUpload, AttachmentGrid, media (Image,
  ImageViewer, Video, Audio, Compare, Carousel, Gallery), Editor, Rating, InputRating, Knob, Marquee, Tour, User,
  QrCode, Share, Keyboard, Gamepad, Prose: parity kept.
- Chart, RadarChart: parity kept. RadarChart has no web source (Slint only).

Owner:

1. Chat set (9 files): keep parity, or mark web-only. Recommendation: keep parity; Space and Personal can use a chat
   surface. Decide before the Slint side is started.
2. Marketing blocks (Logo, PackageManagers, Quote, Post, PricingPlan, PricingTable, Watermark): web done, no Slint.
   These look like site content (rimelight.com) rather than app UI. Recommendation: keep in the library at `planned`
   and confirm with the owner whether they belong in the site package instead. No exclusion set, because the native
   meaning (a card or a price table) exists.
3. Mockups (BrowserMockup, PhoneMockup, WindowMockup): excluded on Slint, see the list below. Superseded 2026-12-10: not excluded; Slint planned.
4. Image, Video, Audio: Audio has 43 props from source, Image 30. Recommendation: keep, and split the playback
   props into a model or theme in phase 5 if the list grows.
5. Editor and Prose: parity kept (Media already has a markdown editor, so native meaning exists).

## Tier 7 (Slint-only, planned on the web)

Decided: kept with web `planned`. D2 says these get full parity, so the web side must be built.

Owner:

1. Stat, ActivityFeed, Tile, RecentList, FilterBar, DescriptionList, ViewSwitcher, FileTile, PresenceDot, StatusDot,
   ActionRow, QuickAction: no props were reconciled because there is no web source. Props are still the seed values
   and need the Slint source read in phase 5.
2. Fold candidates: DescriptionList (list parts), RecentList/ActionRow (List parts), StatusDot/PresenceDot (Badge or
   Avatar status), FileTile (AttachmentGrid part), Tile/ViewSwitcher (Card and Tabs variants). Recommendation: fold
   each into the closest web concept; the owner approves each fold.

## Folds and duplicate names (tiers 1-3)

These are not platform-only. They are recorded because the spec files still exist, so the owner confirms each fold.

| File                          | Folds into                                                                                                                   | Basis                             |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| IconButton                    | Button with `icon` and `tooltip`                                                                                             | D9                                |
| ButtonGroup, SegmentedControl | FieldGroup with Buttons using `active`                                                                                       | D9                                |
| DatePicker, DateRangePicker   | InputDate with `range`                                                                                                       | section 7                         |
| TimePicker                    | InputTime                                                                                                                    | section 7                         |
| TagsInput                     | InputTags                                                                                                                    | section 7                         |
| PinInput                      | InputPin                                                                                                                     | section 7 (web name is input-pin) |
| Tag                           | Chip (removable) or Badge (static)                                                                                           | section 7                         |
| MoreDrawer                    | Drawer (phone bottom sheet); superseded 2026-12-10: Drawer is folded into Slideover, and MoreDrawer's own fold is still open | section 7                         |
| LocaleSelector, ThemeSelector | Select                                                                                                                       | recommendation only               |

## Platform-only marks (`excluded`, D2): owner confirmation

| Component      | Platform                                    | Reason as written in the spec                                                                                                                   |
| -------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| BrowserMockup  | slint (superseded 2026-12-10: not excluded) | Draws a browser window frame around web content. A native app is already a window; there is no browser chrome to mock.                          |
| PhoneMockup    | slint (superseded 2026-12-10: not excluded) | Draws a phone device frame around a screen. Desktop native apps have no phone device frame to mock.                                             |
| WindowMockup   | slint (superseded 2026-12-10: not excluded) | Draws a desktop window frame around a screenshot. Native apps are real windows; the mock would be a window inside a window.                     |
| RouteAnnouncer | slint                                       | Announces client-side (SPA) route changes to screen readers. Native apps have no client-side routes; window titles and focus handle this.       |
| ErrorBoundary  | slint                                       | Solid render-error boundary that replaces a failed subtree. Slint has no render tree errors to catch; Rust errors are handled by the app shell. |

Not marked, but candidates the owner may decide to mark: Dock (web dock, a native taskbar may cover it), Share (OS
share sheet on native), Tour and Watermark (web overlay tours and watermarks have no native twin). Recommendation: keep
parity for all of them.

## Unreconciled (no web source, Slint only)

These have props only from the seed. Phase 5 needs the Slint source read for each:

AccountMenu, ActionRow, ActivityFeed, AttachmentGrid, BoardPage, ButtonGroup, DatePicker, DateRangePicker,
DescriptionList, DetailPage, FileTile, FilterBar, IconButton, ImageViewer, List, ListPage, MoreDrawer, PageState,
PinInput, PresenceDot, PrevNext, ProgressRing, QuickAction, RadarChart, Rail, RecentList, SearchDialog, Section,
SegmentedControl, ShortcutsDialog, SignInScreen, Stat, StatusBar, StatusDot, TabBar, TabStrip, Tag, TagsInput, Tile,
TimePicker, Toolbar, ViewSwitcher.

Web-done files with zero props parsed from source (check for a props type outside `*.types.ts`, or confirm there are
no props): AvatarStack, ChatShimmer, Container, DashboardGroup, DashboardResizeHandle, DashboardToolbar, Dock, Editor,
FloatingAction, Gallery, Knob, Main, Page, PageAside, PageBody, PageHeader, PinInput, Placeholder, PrevNext,
PricingPlan, PricingTable, Prose, QrCode, Quote, Rating, SearchDialog, Section, Share, ShortcutsDialog, SpeedDial,
Spoiler, Tag, TagsInput, TimePicker, Toolbar, Tour, User, Watermark.

## Top owner decisions

1. Approve the five platform-only marks above.
2. Chat set and marketing blocks: keep parity, or site-only (tier 6).
3. Fold list approved 2026-12-10 (MoreDrawer is not in it). Original request: approve the fold list (IconButton, ButtonGroup, SegmentedControl, Date*, TimePicker, TagsInput, PinInput, Tag,
   MoreDrawer).
4. Confirm the Dashboard shell parts and the page templates as library parts (tier 5).
5. Confirm the 108 fallback-typed props get real types (object and model types) in phase 5, file by file.
