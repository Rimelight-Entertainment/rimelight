# App component audit (phase 1, step 6)

Read-only audit for README section 4.11 ("App components: harvest and replace"). Scope: every component defined in the
native apps and shared feature packages, and in rimelight.com `src/components`. Nothing was changed outside this file.

Sources:

- Native repo (`rimelight-native-parity`, branch `parity-phase0`): Slint components are every `component` /
  `export component` line in `*.slint` under `apps/rimelight-space`, `apps/rimelight-media`, `apps/rimelight-personal`,
  `packages/drive_ui`, `packages/mail_ui`, `packages/canvas_ui`, `packages/audit_ui`, `packages/notebook_ui`, `packages/tasks_ui`.
  Test fixtures under `tests/` are excluded (one line at the end). The library list is `packages/ui/rimelight_ui` and
  `packages/ui/rimelight_shell`.
- Web repo (`rimelight-parity`): `apps/rimelight.com/src/components`, excluding `dev/*.audit.tsx`.
- "Used in" = number of other files that reference the name (the defining file is not counted, so in-file use is not
  visible). Counts are from a text search, not a build graph. `0` means no reference outside the defining file.

Class key: **Replace** = copy of a library component; delete it and use the library part with `ui`/`class`.
**Promote** = a shared pattern or one the library lacks; it moves into the library and every copy merges. **Shell** =
native window or frame; moves to `rimelight_shell`, one copy. **Domain** = feature UI, built only from library and shell parts.

Library names checked (Slint `rimelight_ui`; there is no Slint `Badge`, the part is `Tag`; 2026-12-10: `Tag` is renamed `Chip`, `Sheet` becomes `Slideover`, and the folds in README section 7 apply): Accordion, ActionRow,
AttachmentGrid, AttachmentTile, Avatar, AvatarStack, BarChart, Button, ButtonGroup, Card, CalendarGrid, Checkbox, ColorField,
ColorPicker, Combobox, CommandPalette, ConfirmDialog, ContextMenu, DatePicker, DescriptionList, Divider, DropdownMenu,
EmptyState, ErrorState, Field, FileKindTile, FilterBar, Form, IconButton, ImageViewer, Input, List, Modal, ModalDialog,
Menu, NumberInput, Popover, PresenceDot, ProgressRing, Progress, RecentList, RecentRow, Rail, ResizablePanel, ScrollArea,
ScrollView, SearchField, Section, SegmentedControl, Select, Sheet, ShortcutsDialog, Skeleton, Slider, Spinner, SplitPane,
Stat, StatusBar, Stepper, Switch, Table, Tabs, Tag, Textarea, Tile, TimePicker, Timeline, Toolbar, Tooltip, Tree,
ViewSwitcher, and more. Library shell: AppShell, ShellTray, ShellTopBar, Sidebar, SignInScreen, AboutModal, AppMenu.

## Summary

| Location                             |    Rows | Replace | Promote |  Shell |  Domain |
| ------------------------------------ | ------: | ------: | ------: | -----: | ------: |
| Space (`apps/rimelight-space`)       |      53 |      16 |       0 |      5 |      32 |
| Media (`apps/rimelight-media`)       |      46 |      14 |      14 |      3 |      15 |
| Personal (`apps/rimelight-personal`) |      40 |       2 |       4 |      7 |      27 |
| `drive_ui`                           |      15 |       6 |       2 |      0 |       7 |
| `mail_ui`                            |       4 |       0 |       0 |      0 |       4 |
| `canvas_ui`                          |      18 |       3 |       2 |      2 |      11 |
| `audit_ui`                           |      15 |       7 |       0 |      0 |       8 |
| `notebook_ui`                        |       6 |       1 |       0 |      0 |       5 |
| `tasks_ui`                           |       6 |       2 |       0 |      0 |       4 |
| rimelight.com (`src/components`)     |      18 |       6 |       0 |      0 |      12 |
| **Total**                            | **221** |  **57** |  **22** | **17** | **125** |

Plus 149 `dev/*.audit.tsx` files (one line, below) and test fixtures (one line, below). Slint-side counts differ from
the 4.11 inventory (Space 47, Personal 31, Media 45); the inventory missed private helpers and page `*Route` wrappers.

Clashes with library names (4.11 rule: an app may not define a name matching a library component):

| App component                   | Library part                                    | Where                                           | Action                                |
| ------------------------------- | ----------------------------------------------- | ----------------------------------------------- | ------------------------------------- |
| `Modal`                         | `Modal`                                         | Space `areas/content/ui/home.slint:88`          | Replace, delete the copy              |
| `Tree`, `TreeRow`               | `Tree`                                          | Media `apps/desktop/ui/text_page.slint:255,283` | Replace, delete                       |
| `Section`                       | `Section`                                       | Media `apps/desktop/ui/settings_page.slint:16`  | Replace (14 uses)                     |
| `ConfirmDialog`                 | `ConfirmDialog`                                 | Media `apps/desktop/ui/widgets.slint:85`        | Replace (12 uses)                     |
| `EmptyState`                    | `EmptyState`                                    | Media `apps/desktop/ui/widgets.slint:260`       | Replace (23 uses)                     |
| `StatusBar`                     | `StatusBar`                                     | Media `apps/desktop/ui/widgets.slint:153`       | Replace (10 uses)                     |
| `Chip` (no aliases, 2026-12-10) | none; `Chip` is the removable tag (Slint `Tag`) | Media `apps/desktop/ui/image_page.slint:62`     | Replace with `Badge` (static), delete |

Other names used by two or more app files (not library clashes, but they must become one copy): `AppWindow` (3 apps,
each its own root window, allowed), `PanelField` (2 Space files), `ColumnTitle` (Space, Media), `SetupWindow` (Media,
Personal), `UpdateWindow` (Space, Personal), `WorkspaceSwitchRow` (Space, Personal), `FocusOverlay` (Space, Personal),
`SettingsModal` (Media, Personal), `AssetsPage` and `AssetsDialogs` (Space, Personal), `OverviewPage` and `HomePage`
(different content per app; name only).

## Space (`apps/rimelight-space`)

| Name                   | File (line)                                 | Renders                        | Used in | Class   | Target / note                                                 |
| ---------------------- | ------------------------------------------- | ------------------------------ | ------: | ------- | ------------------------------------------------------------- |
| AdminMailPage          | areas/admin/ui/mail.slint:80                | admin mail settings page       |       1 | Domain  | page                                                          |
| AdminOrganisationPage  | areas/admin/ui/organisation.slint:86        | organisation settings page     |       2 | Domain  | page                                                          |
| RoleList               | areas/admin/ui/roles.slint:43               | role list                      |       0 | Domain  | List                                                          |
| AdminRolesPage         | areas/admin/ui/roles.slint:149              | roles admin page               |       2 | Domain  | page                                                          |
| SectionTitle           | areas/admin/ui/types-tags.slint:54          | bold heading text              |       0 | Replace | `Section` header; `class` "text-sm font-semibold"             |
| ColumnTitle            | areas/admin/ui/types-tags.slint:62          | table column header            |       1 | Replace | `Table` header cell; `class` "text-xs font-medium text-muted" |
| CellText               | areas/admin/ui/types-tags.slint:72          | table cell text                |       0 | Replace | `Table` cell; `class` "text-sm text-primary"                  |
| AdminTypesTagsPage     | areas/admin/ui/types-tags.slint:81          | types and tags admin           |       2 | Domain  | page                                                          |
| AdminUsersPage         | areas/admin/ui/users.slint:125              | users admin                    |       2 | Domain  | page                                                          |
| DepartmentsPage        | areas/company/ui/departments.slint:39       | departments                    |       1 | Domain  | page                                                          |
| EmployeesPage          | areas/company/ui/employees.slint:29         | employees                      |       1 | Domain  | page                                                          |
| LocationsPage          | areas/company/ui/locations.slint:51         | locations                      |       1 | Domain  | page                                                          |
| ProfilePage            | areas/company/ui/profile.slint:82           | person profile                 |       1 | Domain  | page                                                          |
| TeamPage               | areas/company/ui/team.slint:25              | one team                       |       3 | Domain  | page                                                          |
| TeamsPage              | areas/company/ui/teams.slint:53             | teams list                     |       1 | Domain  | page                                                          |
| ContentCollectionsPage | areas/content/ui/collections.slint:76       | collections                    |       2 | Domain  | page                                                          |
| Modal                  | areas/content/ui/home.slint:88              | modal dialog (private copy)    |       0 | Replace | `Modal`. Clash, delete the copy                               |
| ContentHomePage        | areas/content/ui/home.slint:124             | content home                   |       2 | Domain  | page                                                          |
| ToolbarRule            | areas/content/ui/page.slint:62              | rule in a toolbar              |       0 | Replace | `Divider`; `class` "bg-border"                                |
| FormatButton           | areas/content/ui/page.slint:69              | format toggle                  |       0 | Replace | `Button` with `active` in a `FieldGroup` (D9)                 |
| PanelField             | areas/content/ui/page.slint:103             | label over input in side panel |       1 | Replace | `Field`. Same name as the projects copy (merge)               |
| StatusTag              | areas/content/ui/page.slint:116             | status label                   |       0 | Replace | `Badge` (static); colour via `class`                          |
| ContentPageView        | areas/content/ui/page.slint:139             | content editor page            |       2 | Domain  | page                                                          |
| ContentReviewsPage     | areas/content/ui/reviews.slint:23           | reviews                        |       2 | Domain  | page                                                          |
| HomeRow                | areas/home/ui/home.slint:56                 | row in a recent list           |       0 | Replace | `RecentRow` inside `RecentList`                               |
| HomePage               | areas/home/ui/home.slint:115                | home dashboard                 |       3 | Domain  | page (Media also has `HomePage`)                              |
| ProjectMembersPage     | areas/management/ui/members.slint:60        | project members                |       1 | Domain  | page                                                          |
| FormField              | areas/management/ui/settings.slint:36       | label plus field               |       0 | Replace | `Field`                                                       |
| ProjectSettingsPage    | areas/management/ui/settings.slint:51       | project settings               |       1 | Domain  | page                                                          |
| CreateProjectDialog    | areas/projects/ui/create-project.slint:14   | create-project dialog          |       1 | Domain  | composes `Modal`, `Field`                                     |
| PanelRow               | areas/projects/ui/issue.slint:124           | key and value row              |       0 | Replace | `DescriptionList`                                             |
| PanelValue             | areas/projects/ui/issue.slint:141           | value cell in a panel row      |       0 | Replace | `DescriptionList`                                             |
| IssueDetailPage        | areas/projects/ui/issue.slint:168           | issue detail                   |       1 | Domain  | page                                                          |
| SortHeader             | areas/projects/ui/issues.slint:30           | sortable column header         |       0 | Replace | `Table` sortable header                                       |
| IssuesPage             | areas/projects/ui/issues.slint:69           | issues list                    |       2 | Domain  | page                                                          |
| PanelField             | areas/projects/ui/new-issue.slint:22        | label over input in dialog     |       1 | Replace | `Field`. Merge with the content copy                          |
| NewIssueDialog         | areas/projects/ui/new-issue.slint:37        | new issue dialog               |       1 | Domain  | composes `Modal`, `Field`                                     |
| NewSprintDialog        | areas/projects/ui/new-sprint.slint:12       | new sprint dialog              |       1 | Domain  | composes `Modal`, `Field`                                     |
| CountBars              | areas/projects/ui/overview.slint:34         | labelled count bars            |       0 | Replace | `BarChart`                                                    |
| RecentIssue            | areas/projects/ui/overview.slint:76         | recent issue row               |       0 | Replace | `RecentRow`                                                   |
| OverviewPage           | areas/projects/ui/overview.slint:128        | projects overview              |       3 | Domain  | page (Personal also has `OverviewPage`)                       |
| WorkspaceSwitchRow     | crates/space_ui/ui/app.slint:105            | workspace switcher row         |       1 | Shell   | `rimelight_shell`; Personal copy merges                       |
| AppWindow              | crates/space_ui/ui/app.slint:185            | main window                    |      58 | Shell   | app root (keep per app)                                       |
| AssetsPage             | crates/space_ui/ui/drive-page.slint:145     | drive page                     |       3 | Domain  | merge with Personal copy into `drive_ui`                      |
| AssetsDialogs          | crates/space_ui/ui/drive-page.slint:324     | drive dialogs                  |       4 | Domain  | merge with Personal copy into `drive_ui`                      |
| AdminAssetTagsPage     | crates/space_ui/ui/drive-page.slint:409     | asset tags admin               |       1 | Domain  | wraps `DriveTagsEditor`                                       |
| AdminAssetRolesPage    | crates/space_ui/ui/drive-page.slint:427     | asset roles admin              |       1 | Domain  | wraps `DriveRolesEditor`                                      |
| AdminAssetAccessPage   | crates/space_ui/ui/drive-page.slint:451     | asset access admin             |       1 | Domain  | wraps `DriveAssignmentsEditor`                                |
| AdminAuditPage         | crates/space_ui/ui/drive-page.slint:509     | audit admin                    |       1 | Domain  | wraps `audit_ui`                                              |
| FocusOverlay           | crates/space_ui/ui/focus.slint:35           | focus overlay                  |       3 | Shell   | `rimelight_shell`; Personal copy merges                       |
| SpaceTray              | crates/space_ui/ui/main.slint:110           | tray                           |       1 | Shell   | `ShellTray`                                                   |
| AppStories             | crates/space_ui/ui/stories/stories.slint:5  | story harness (dev)            |       2 | Domain  | gallery, not shipped                                          |
| UpdateWindow           | crates/space_update_slint/ui/update.slint:5 | update window                  |       4 | Shell   | `rimelight_shell`; Personal copy merges                       |

## Media (`apps/rimelight-media/apps/desktop/ui`)

| Name            | File (line)            | Renders                                       | Used in | Class   | Target / note                                  |
| --------------- | ---------------------- | --------------------------------------------- | ------: | ------- | ---------------------------------------------- |
| NavButton       | app.slint:35           | navigation rail item                          |       0 | Replace | `Rail` item                                    |
| MediaSlot       | app.slint:102          | slot that hosts a page                        |       1 | Domain  | keep                                           |
| AppWindow       | app.slint:164          | main window                                   |      58 | Shell   | app root                                       |
| CameraPage      | camera_page.slint:15   | camera page                                   |       1 | Domain  | page                                           |
| SnipWindow      | capture.slint:18       | screenshot snip overlay                       |       3 | Domain  | native capture window                          |
| RecBar          | capture.slint:262      | floating recording bar                        |       2 | Domain  | native capture window                          |
| Tray            | capture.slint:331      | tray (inherits `ShellTray`)                   |       3 | Shell   | `ShellTray`                                    |
| CastPopup       | cast_popup.slint:8     | cast-device popup                             |       1 | Domain  | composes `Popover`                             |
| FileIcon        | files_page.slint:120   | file-kind icon                                |       0 | Replace | `FileKindTile`                                 |
| ColumnTitle     | files_page.slint:174   | table column header                           |       1 | Replace | `Table` header cell                            |
| DetailLine      | files_page.slint:193   | key and value line                            |       0 | Replace | `DescriptionList`                              |
| FilesDialog     | files_page.slint:215   | file operations dialog                        |       0 | Domain  | composes `Modal`                               |
| FilesPage       | files_page.slint:256   | files page                                    |       1 | Domain  | page                                           |
| HomePage        | home.slint:8           | home                                          |       3 | Domain  | page (Space also has `HomePage`)               |
| Swatch          | image_page.slint:17    | colour swatch                                 |       0 | Promote | colour picker set (`ColorPicker` swatches)     |
| Handle          | image_page.slint:35    | drag handle                                   |       1 | Promote | resize handle (`SplitPane` / `ResizablePanel`) |
| Chip            | image_page.slint:62    | status chip                                   |       1 | Replace | `Badge`. Clash, delete                         |
| PickerField     | image_page.slint:90    | colour field                                  |       0 | Replace | `ColorField`                                   |
| ImagePage       | image_page.slint:112   | image page                                    |       1 | Domain  | page                                           |
| TrackRow        | media_page.slint:17    | row in track popup                            |       0 | Promote | media controls (web Audio/Video)               |
| TrackPopup      | media_page.slint:45    | audio track popup                             |       0 | Promote | media controls (web Audio/Video)               |
| SubtitlePopup   | media_page.slint:77    | subtitle popup                                |       0 | Promote | media controls (web Video)                     |
| SpeedPopup      | media_page.slint:133   | playback speed popup                          |       0 | Promote | media controls (web Audio/Video)               |
| TrimHandle      | media_page.slint:181   | trim handle                                   |       0 | Promote | resize handle (with `Handle`)                  |
| WaveBars        | media_page.slint:203   | waveform bars                                 |       0 | Promote | media controls (web Audio)                     |
| MediaPage       | media_page.slint:218   | media page                                    |       1 | Domain  | page                                           |
| Section         | settings_page.slint:16 | settings section                              |      14 | Replace | `Section`. Clash, delete                       |
| KeyRow          | settings_page.slint:24 | keyboard shortcut row                         |       0 | Promote | settings set (merge with `ShortcutInfoRow`)    |
| FolderRow       | settings_page.slint:45 | folder path row                               |       1 | Domain  | composes `Field`, `Button`                     |
| SettingsModal   | settings_page.slint:59 | settings modal                                |       3 | Promote | settings set (Personal copy merges)            |
| Group           | setup.slint:8          | setup step group                              |       5 | Domain  | private layout helper                          |
| SetupWindow     | setup.slint:15         | setup window                                  |       6 | Shell   | `rimelight_shell`; Personal copy merges        |
| MediaShortcuts  | shortcuts.slint:7      | shortcuts dialog (inherits `ShortcutsDialog`) |       1 | Domain  | content only                                   |
| Editor          | text_page.slint:19     | markdown editor                               |      10 | Promote | web `Editor` parity (with `MdLine`, `Preview`) |
| MdLine          | text_page.slint:130    | markdown line                                 |       0 | Promote | web `Editor`                                   |
| Preview         | text_page.slint:240    | markdown preview                              |       6 | Promote | web `Editor` / `Prose`                         |
| TreeRow         | text_page.slint:255    | tree row                                      |       8 | Replace | `Tree`. Clash, delete                          |
| Tree            | text_page.slint:283    | file tree                                     |      13 | Replace | `Tree`. Clash, delete                          |
| TextPage        | text_page.slint:303    | text page                                     |       1 | Domain  | page                                           |
| VoicePage       | voice_page.slint:16    | voice page                                    |       1 | Domain  | page                                           |
| ToolButton      | widgets.slint:31       | icon button (inherits `IconButton`)           |       8 | Replace | Button with `icon` and `tooltip` (D9)          |
| StageIconButton | widgets.slint:37       | icon button on the stage                      |       3 | Replace | Button with `icon`; `class` for stage colours  |
| ConfirmDialog   | widgets.slint:85       | confirm dialog                                |      12 | Replace | `ConfirmDialog`. Clash, delete                 |
| StatusBar       | widgets.slint:153      | status bar                                    |      10 | Replace | `StatusBar`. Clash, delete                     |
| ColourLoupe     | widgets.slint:214      | colour loupe                                  |       2 | Promote | colour picker set (`ColorPicker` parts)        |
| EmptyState      | widgets.slint:260      | empty state                                   |      23 | Replace | `EmptyState`. Clash, delete                    |

## Personal (`apps/rimelight-personal`)

| Name                 | File (line)                                          | Renders                            | Used in | Class   | Target / note                         |
| -------------------- | ---------------------------------------------------- | ---------------------------------- | ------: | ------- | ------------------------------------- |
| SetupWindow          | apps/desktop/ui/setup.slint:6                        | setup window                       |       6 | Shell   | `rimelight_shell`; Media copy merges  |
| UpdateWindow         | apps/desktop/ui/update.slint:5                       | update window                      |       4 | Shell   | `rimelight_shell`; Space copy merges  |
| FinancesPage         | crates/features/finances/ui/finances.slint:64        | finances                           |       1 | Domain  | page                                  |
| FocusCard            | crates/features/focus/ui/focus.slint:18              | focus timer card (inherits `Card`) |       0 | Domain  | `Card` composition                    |
| MetronomeCard        | crates/features/focus/ui/focus.slint:113             | metronome card                     |       0 | Domain  | `Card` composition                    |
| StretchCard          | crates/features/focus/ui/focus.slint:178             | stretch card                       |       0 | Domain  | `Card` composition                    |
| FocusWidget          | crates/features/focus/ui/focus.slint:263             | focus widget                       |       2 | Domain  | composes the cards                    |
| HabitsPage           | crates/features/habits/ui/habits.slint:55            | habits                             |       1 | Domain  | page                                  |
| HealthPage           | crates/features/health/ui/health.slint:80            | health                             |       1 | Domain  | page                                  |
| HousingPage          | crates/features/housing/ui/housing.slint:64          | housing                            |       1 | Domain  | page                                  |
| MusicBlockCard       | crates/features/music/ui/music.slint:76              | music block card (inherits `Card`) |       0 | Domain  | `Card` composition                    |
| MusicPage            | crates/features/music/ui/music.slint:152             | music                              |       1 | Domain  | page                                  |
| OverviewPage         | crates/features/overview/ui/overview.slint:34        | overview                           |       3 | Domain  | page                                  |
| ProjectsPage         | crates/features/projects/ui/projects.slint:24        | projects                           |       1 | Domain  | page                                  |
| AssetsPage           | crates/features/storage/ui/storage.slint:145         | storage page                       |       3 | Domain  | merge with Space copy into `drive_ui` |
| AssetsDialogs        | crates/features/storage/ui/storage.slint:320         | storage dialogs                    |       4 | Domain  | merge with Space copy into `drive_ui` |
| WatchlistPage        | crates/features/watchlist/ui/watchlist.slint:49      | watchlist                          |       1 | Domain  | page                                  |
| BackendUpdateOverlay | crates/rimelight_personal_ui_slint/ui/about.slint:12 | backend update overlay             |       2 | Shell   | beside `UpdateWindow`                 |
| WorkspaceSwitchRow   | crates/rimelight_personal_ui_slint/ui/app.slint:132  | workspace switcher row             |       1 | Shell   | merge with Space copy                 |
| AppWindow            | crates/rimelight_personal_ui_slint/ui/app.slint:212  | main window                        |      58 | Shell   | app root                              |
| PersonalTray         | crates/rimelight_personal_ui_slint/ui/app.slint:1503 | tray (inherits `ShellTray`)        |       1 | Shell   | `ShellTray`                           |
| AdminAssetTagsRoute  | ui/pages/admin.slint:34                              | asset tags route                   |       1 | Domain  | wraps `drive_ui`                      |
| AdminAuditRoute      | ui/pages/admin.slint:51                              | audit route                        |       1 | Domain  | wraps `audit_ui`                      |
| FinancesRoute        | ui/pages/finances.slint:39                           | finances route                     |       2 | Domain  | route                                 |
| FocusOverlay         | ui/pages/focus.slint:39                              | focus overlay                      |       3 | Shell   | merge with Space copy                 |
| HabitsRoute          | ui/pages/habits.slint:38                             | habits route                       |       1 | Domain  | route                                 |
| HealthRoute          | ui/pages/health.slint:102                            | health route                       |       2 | Domain  | route                                 |
| HousingRoute         | ui/pages/housing.slint:40                            | housing route                      |       2 | Domain  | route                                 |
| MusicRoute           | ui/pages/music.slint:79                              | music route                        |       1 | Domain  | route                                 |
| OverviewRoute        | ui/pages/overview.slint:31                           | overview route                     |       2 | Domain  | route                                 |
| PlaceholderPage      | ui/pages/placeholder.slint:5                         | "not yet" placeholder              |       1 | Replace | `EmptyState`                          |
| ProfilePresenceDot   | ui/pages/profile.slint:35                            | presence dot                       |       0 | Replace | `PresenceDot`                         |
| ProfileRoute         | ui/pages/profile.slint:46                            | profile route                      |       1 | Domain  | route                                 |
| ProjectsRoute        | ui/pages/projects.slint:35                           | projects route                     |       2 | Domain  | route                                 |
| SettingsSection      | ui/pages/settings.slint:60                           | settings section                   |       0 | Promote | settings set (`Section` look)         |
| ShortcutInfoRow      | ui/pages/settings.slint:68                           | shortcut info row                  |       0 | Promote | settings set (merge with `KeyRow`)    |
| SettingsSubheader    | ui/pages/settings.slint:91                           | settings subheader text            |       0 | Promote | settings set                          |
| SettingsModal        | ui/pages/settings.slint:97                           | settings modal                     |       3 | Promote | settings set (Media copy merges)      |
| AssetsRoute          | ui/pages/storage.slint:12                            | storage route                      |       1 | Domain  | route                                 |
| WatchlistRoute       | ui/pages/watchlist.slint:87                          | watchlist route                    |       1 | Domain  | route                                 |

## Shared feature packages

### `packages/drive_ui`

| Name                   | File (line)         | Renders             | Used in | Class   | Target / note                               |
| ---------------------- | ------------------- | ------------------- | ------: | ------- | ------------------------------------------- |
| DriveTagsEditor        | ui/admin.slint:63   | tags editor         |       2 | Domain  | feature                                     |
| DriveRolesEditor       | ui/admin.slint:165  | roles editor        |       1 | Domain  | feature                                     |
| DriveAssignmentsEditor | ui/admin.slint:308  | assignments editor  |       1 | Domain  | feature                                     |
| DrivePaneTitle         | ui/drive.slint:127  | pane title          |       0 | Replace | `Section` header                            |
| DriveGesture           | ui/drive.slint:150  | drag gesture helper |       0 | Domain  | behaviour only                              |
| DriveItemMenu          | ui/drive.slint:227  | item context menu   |       0 | Replace | `ContextMenu`                               |
| DriveToolbar           | ui/drive.slint:290  | toolbar             |       2 | Replace | `Toolbar` (contents stay in drive_ui)       |
| DriveFolderTree        | ui/drive.slint:488  | folder tree         |       2 | Replace | `Tree`                                      |
| DriveGrid              | ui/drive.slint:547  | file grid           |       2 | Domain  | composes `AttachmentGrid`, `AttachmentTile` |
| DriveList              | ui/drive.slint:877  | file list           |       2 | Replace | `Table`                                     |
| DriveInspector         | ui/drive.slint:1018 | item inspector      |       2 | Domain  | composes `DescriptionList`                  |
| DriveUsageBar          | ui/drive.slint:1257 | storage usage bar   |       2 | Replace | `Progress`                                  |
| DriveUploadsPanel      | ui/drive.slint:1297 | uploads list        |       2 | Promote | `FileUpload` parts (new)                    |
| DriveDialogs           | ui/drive.slint:1464 | drive dialogs       |       2 | Domain  | composes `Modal`                            |
| DriveDropOverlay       | ui/drive.slint:1741 | drop zone overlay   |       2 | Promote | `FileUpload` drop zone (new)                |

### `packages/mail_ui`

| Name            | File (line)        | Renders             | Used in | Class  | Target / note              |
| --------------- | ------------------ | ------------------- | ------: | ------ | -------------------------- |
| MailPage        | ui/mail.slint:356  | mail page           |       2 | Domain | page                       |
| MailSuggestions | ui/mail.slint:1438 | address suggestions |       0 | Domain | composes `Popover`, `List` |
| MailDialogs     | ui/mail.slint:1495 | mail dialogs        |       5 | Domain | composes `Modal`           |
| MailRoute       | ui/mail.slint:2682 | mail route          |       2 | Domain | route                      |

### `packages/canvas_ui`

| Name                 | File (line)                  | Renders                                  | Used in | Class   | Target / note                               |
| -------------------- | ---------------------------- | ---------------------------------------- | ------: | ------- | ------------------------------------------- |
| CanvasItem           | ui/canvas-item.slint:12      | canvas item                              |       2 | Domain  | canvas layer                                |
| CanvasListPage       | ui/canvas-list.slint:98      | canvas list page                         |       3 | Domain  | page                                        |
| CanvasSharingDialogs | ui/canvas-list.slint:429     | sharing dialogs                          |       1 | Domain  | composes `Modal`                            |
| CanvasGridLayer      | ui/canvas-overlays.slint:15  | grid layer                               |       1 | Domain  | canvas layer                                |
| CanvasPeersLayer     | ui/canvas-overlays.slint:60  | peers layer                              |       1 | Domain  | canvas layer                                |
| CanvasAvatars        | ui/canvas-overlays.slint:123 | collaborator avatars                     |       1 | Replace | `AvatarStack`                               |
| CanvasCropLayer      | ui/canvas-overlays.slint:172 | crop layer                               |       1 | Domain  | canvas layer                                |
| CanvasHierarchyPanel | ui/canvas-overlays.slint:305 | layer hierarchy                          |       1 | Domain  | composes `Tree`                             |
| CanvasSlideshow      | ui/canvas-overlays.slint:416 | slideshow                                |       1 | Domain  | canvas layer                                |
| CanvasAssetsDialog   | ui/canvas-overlays.slint:523 | assets dialog                            |       1 | Domain  | composes `Modal`                            |
| CanvasWindowPicker   | ui/canvas-overlays.slint:648 | window picker                            |       1 | Domain  | composes `Modal`                            |
| CanvasPoppedOut      | ui/canvas-overlays.slint:729 | popped-out canvas frame                  |       1 | Shell   | popout frame (with `CanvasPopout`)          |
| CanvasPopout         | ui/canvas-popout.slint:19    | popout window                            |       7 | Shell   | popout frame                                |
| CanvasHandle         | ui/canvas.slint:31           | resize handle                            |       0 | Promote | resize handle (with `Handle`, `TrimHandle`) |
| CanvasChip           | ui/canvas.slint:40           | status chip                              |       0 | Replace | `Badge`                                     |
| CanvasBusyChip       | ui/canvas.slint:61           | busy chip                                |       0 | Promote | `Badge` + `Spinner` (busy state)            |
| CanvasToolButton     | ui/canvas.slint:101          | tool icon button (inherits `IconButton`) |       0 | Replace | Button with `icon` and `tooltip`            |
| CanvasPage           | ui/canvas.slint:112          | canvas page                              |       8 | Domain  | page                                        |

### `packages/audit_ui`

| Name                 | File (line)         | Renders                 | Used in | Class   | Target / note                            |
| -------------------- | ------------------- | ----------------------- | ------: | ------- | ---------------------------------------- |
| AuditFilterField     | ui/audit.slint:188  | filter input            |       0 | Replace | `Field` inside `FilterBar`               |
| AuditFilterBar       | ui/audit.slint:213  | filter bar              |       2 | Replace | `FilterBar`                              |
| AuditSavedFilters    | ui/audit.slint:320  | saved filters row       |       2 | Domain  | composes `Button`                        |
| AuditExportButtons   | ui/audit.slint:356  | export buttons          |       2 | Replace | `FieldGroup` with Buttons using `active` |
| AuditVerifyPanel     | ui/audit.slint:392  | hash-chain verify panel |       2 | Domain  | feature                                  |
| AuditSwitch          | ui/audit.slint:421  | switch row              |       2 | Replace | `Switch`                                 |
| AuditEventDetail     | ui/audit.slint:441  | event detail            |       0 | Domain  | composes `DescriptionList`               |
| AuditLogRow          | ui/audit.slint:474  | log row                 |       0 | Replace | `Table` row                              |
| AuditLogTable        | ui/audit.slint:579  | log table               |       2 | Replace | `Table`                                  |
| AuditBarList         | ui/audit.slint:690  | ranked bars             |       0 | Replace | `BarChart`                               |
| AuditStatsPanel      | ui/audit.slint:743  | stats panel             |       2 | Domain  | composes `Stat`, `BarChart`              |
| AuditRetentionEditor | ui/audit.slint:777  | retention editor        |       2 | Domain  | feature                                  |
| AuditRulesEditor     | ui/audit.slint:824  | rules editor            |       2 | Domain  | feature                                  |
| AuditSchedulesEditor | ui/audit.slint:939  | schedules editor        |       2 | Domain  | feature                                  |
| AuditPurgeRow        | ui/audit.slint:1041 | purge row               |       2 | Domain  | feature                                  |

### `packages/notebook_ui`

| Name           | File (line)            | Renders         | Used in | Class   | Target / note      |
| -------------- | ---------------------- | --------------- | ------: | ------- | ------------------ |
| NotebooksPage  | ui/notebooks.slint:33  | notebooks page  |       5 | Domain  | page               |
| NotebooksRoute | ui/notebooks.slint:616 | notebooks route |       1 | Domain  | route              |
| NotebookRoute  | ui/notebooks.slint:676 | notebook route  |       3 | Domain  | route              |
| NoteCardItem   | ui/notes.slint:71      | note card       |       0 | Replace | `Card` (grid item) |
| NotesPage      | ui/notes.slint:227     | notes page      |       5 | Domain  | page               |
| NotesRoute     | ui/notes.slint:952     | notes route     |       2 | Domain  | route              |

### `packages/tasks_ui`

| Name           | File (line)        | Renders         | Used in | Class   | Target / note               |
| -------------- | ------------------ | --------------- | ------: | ------- | --------------------------- |
| PriorityWord   | ui/todos.slint:41  | priority label  |       0 | Replace | `Badge`                     |
| TodoRowItem    | ui/todos.slint:53  | todo row        |       0 | Replace | `ActionRow` with `Checkbox` |
| TodoSection    | ui/todos.slint:174 | todo section    |       0 | Domain  | composes `Section`          |
| TodosPage      | ui/todos.slint:205 | todos page      |       5 | Domain  | page                        |
| QuickTodoModal | ui/todos.slint:416 | quick-add modal |       4 | Domain  | composes `Modal`            |
| TasksRoute     | ui/todos.slint:566 | tasks route     |       3 | Domain  | route                       |

## rimelight.com (`apps/rimelight.com/src/components`)

Excluding `dev/*.audit.tsx`. `blocks/index.ts` is a barrel (`siteBlockRenderers`), not a component.

| Name                  | File                                      | Renders             | Used in | Class   | Target / note                                              |
| --------------------- | ----------------------------------------- | ------------------- | ------: | ------- | ---------------------------------------------------------- |
| ComponentShowcase     | ComponentShowcase.tsx                     | component showcase  |       0 | Domain  | no importer; delete or move to gallery after confirming    |
| AppHeader             | app/AppHeader.tsx                         | site header         |       1 | Replace | `Header` + `NavigationMenu` (4.11)                         |
| AppFooter             | app/AppFooter.tsx                         | site footer         |       1 | Replace | `Footer` (4.11)                                            |
| NewsletterSignup      | app/NewsletterSignup.tsx                  | newsletter form     |       1 | Domain  | site Domain (4.11); built from `Form`, `Field`, `Input`    |
| Turnstile             | app/Turnstile.tsx                         | bot-check widget    |       1 | Domain  | site Domain (4.11)                                         |
| ApiDocumentationBlock | blocks/ApiDocumentationBlock.tsx          | API docs block      |       1 | Domain  | block renderer                                             |
| LivePreviewBlock      | blocks/LivePreviewBlock.tsx               | live preview block  |       1 | Domain  | block renderer                                             |
| RadarChartBlock       | blocks/RadarChartBlock.tsx                | radar chart block   |       1 | Domain  | wraps the chart; `RadarChart` is the library part          |
| DocBlocks             | docs/DocBlocks.tsx                        | docs block renderer |       1 | Domain  | block renderer                                             |
| DocsPage              | docs/DocsPage.tsx                         | docs page           |       3 | Domain  | composes `Sidebar`, `Prose`                                |
| GrandTaleHeader       | franchises/grand-tale/GrandTaleHeader.tsx | franchise header    |       2 | Replace | `Header`; brand stays in Domain                            |
| GuidesSidebar         | franchises/grand-tale/GuidesSidebar.tsx   | guides sidebar      |       1 | Replace | `Sidebar` (near-miss of library `Sidebar`)                 |
| WikiSidebar           | franchises/grand-tale/WikiSidebar.tsx     | wiki sidebar        |       1 | Replace | `Sidebar` (near-miss)                                      |
| BlogOgCard            | og/BlogOgCard.tsx                         | blog OG card        |       0 | Domain  | site Domain (4.11); no static importer, check the OG route |
| DocsOgCard            | og/DocsOgCard.tsx                         | docs OG card        |       0 | Domain  | site Domain (4.11); no static importer, check the OG route |
| StoreSidebar          | store/StoreSidebar.tsx                    | store sidebar       |       1 | Replace | `Sidebar` (near-miss)                                      |
| ColorTestingMatrix    | dev/ColorTestingMatrix.tsx                | colour matrix       |       0 | Domain  | move to gallery Foundations (4.11)                         |
| ComponentAuditShell   | dev/ComponentAuditShell.tsx               | audit page harness  |       1 | Domain  | becomes the web gallery (5.2)                              |

Web clashes: none exact. Near-misses `GuidesSidebar`, `WikiSidebar`, `StoreSidebar` (library `Sidebar`) and `AppHeader`,
`AppFooter` (library `Header`, `Footer`). They are compositions, so the names are allowed but should not grow.

## Not classified (one line each)

- `apps/rimelight.com/src/components/dev/audits/*.audit.tsx`: 149 files, one per library component at `/dev/components`.
  They become gallery stories (5.2). Helpers `registry.ts`, `types.ts`, `table-showcase-data.ts` are not components.
- Slint test fixtures (`crates/space_ui/tests/ui/markup/*.slint`, `packages/ui/rimelight_ui/tests/ui/markup/*.slint`): about
  30 `*Form` windows. Not shipped, not classified.

## Promote list

Each entry names the target and the copies that merge into it.

| #   | Pattern            | Copies (merge into one)                                                                                                                   | Target                                                                                    |
| --- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| P1  | Settings set       | Media `SettingsModal`, `KeyRow`; Personal `SettingsModal`, `SettingsSection`, `SettingsSubheader`, `ShortcutInfoRow`                      | new `SettingsModal`, `SettingsSection`, `SettingsRow` in `rimelight_ui`; web Settings set |
| P2  | Resize handle      | Media `Handle`, `TrimHandle`; `CanvasHandle`                                                                                              | `SplitPane` handle part; web `Splitter` handle                                            |
| P3  | Colour tools       | Media `Swatch`, `ColourLoupe`                                                                                                             | `ColorPicker` parts (swatch, loupe); `ColorField` for `PickerField` (Replace)             |
| P4  | Media controls     | Media `TrackRow`, `TrackPopup`, `SubtitlePopup`, `SpeedPopup`, `WaveBars`                                                                 | web Audio and Video parts; `DropdownMenu` for popups                                      |
| P5  | Markdown editor    | Media `Editor`, `MdLine`, `Preview`                                                                                                       | web `Editor` (and `Prose` for the preview)                                                |
| P6  | File upload        | Drive `DriveUploadsPanel` (list), `DriveDropOverlay` (drop zone)                                                                          | new `FileUpload` (drop zone + list parts) in `rimelight_ui`; web `FileUpload`             |
| P7  | Busy chip          | `CanvasBusyChip`                                                                                                                          | `Badge` with a busy state (`Spinner`)                                                     |
| P8  | Feature duplicates | Space and Personal `AssetsPage`, `AssetsDialogs`                                                                                          | `drive_ui` (one copy)                                                                     |
| P9  | Shell duplicates   | `WorkspaceSwitchRow` (2), `FocusOverlay` (2), `UpdateWindow` (2), `SetupWindow` (2), `BackendUpdateOverlay`, trays (3), popout frames (2) | `rimelight_shell` (one copy each)                                                         |

Replace-with-clash deletions (Modal, Tree, Section, ConfirmDialog, EmptyState, StatusBar, Chip) are in the clash table
above and are not promotions.

## Corrections to 4.11

- Key-value rows (`PanelRow`, `PanelValue`, `DetailLine`) are Replace to `DescriptionList`, not Promote. The library has it.
- `FileIcon` is Replace to `FileKindTile`, not Promote. The library has it.
- Record rows (`HomeRow`, `RecentIssue`) are Replace to `RecentRow`. `NoteCardItem` is Replace to `Card`, and
  `TodoRowItem` to `ActionRow`. Only shapes the library cannot express stay Promote.
- `CountBars` and `AuditBarList` are Replace to `BarChart`. `AuditLogTable` and `SortHeader` are Replace to `Table`.
- `FormField` (Space) is Replace to `Field`. `PlaceholderPage` is Replace to `EmptyState`. `ProfilePresenceDot` is Replace to `PresenceDot`.
- `ToolButton`, `StageIconButton`, `CanvasToolButton` are Replace to Button with `icon` and `tooltip` (IconButton folded, D9).
- Slint `Tag` is renamed `Chip` (removable). `Badge` is the static label (2026-12-10). Section 7 has the same split.
  Decision 3 below.
- The 4.11 Domain list missed `CanvasPoppedOut`, `RecBar` and `SnipWindow` (native windows, kept Domain or Shell as shown).

## Decisions needed from the owner

Grouped. Each has a recommendation. The top 10 are marked with a leading number.

### Clashes and naming

1. **Delete the six app copies that clash with library names** (`Modal`, `Tree`, `Section`, `ConfirmDialog`, `EmptyState`,
   `StatusBar`) and the `Chip` name clash. **Recommendation: yes.** These are the 4.11 rule. Media uses `EmptyState` 23 times and
   `ConfirmDialog` 12 times, so the swap is mechanical.
2. **Slint `Tag` vs web `Chip`/`Badge`.** The library has `Tag`; section 7 says `Chip` or `Badge`. **Recommendation:** add
   `Badge` (static) and `Chip` (removable) in Slint, and no aliases (2026-12-10): `Tag` is renamed `Chip`. This matches section 7.

### Promote

3. **Settings set (P1).** Create `SettingsModal`, `SettingsSection`, `SettingsRow` in the library and merge Media and
   Personal. **Recommendation: yes.** Two apps, eight copies.
4. **File upload (P6).** New `FileUpload` (drop zone plus list) for Slint and web. **Recommendation: yes**, build it in
   `drive_ui` first and promote when mail or canvas needs it, to avoid designing it without a second user.
5. **Media controls and markdown editor (P4, P5).** Keep them Promote against the web Audio, Video and Editor, or keep them
   Domain in Media. **Recommendation:** promote the Editor (markdown is shared with the web); keep media popups in Media
   until the web Audio and Video parts exist, to avoid two half-built versions.
6. **Resize handle and colour tools (P2, P3).** One `Handle` in the library, and colour swatch and loupe as `ColorPicker`
   parts. **Recommendation: yes**, low risk.

### Shell and ownership

7. **Shell duplicates (P9) move to `rimelight_shell`.** `WorkspaceSwitchRow`, `FocusOverlay`, `UpdateWindow`, `SetupWindow`,
   the trays and popout frames exist in two or three apps. **Recommendation: yes**, one copy each (D2 with reason).
8. **Drive pages (P8).** Move Space and Personal `AssetsPage` and `AssetsDialogs` into `drive_ui`. **Recommendation: yes.**
   Each app keeps only its route wrapper.

### Web

9. **Web dev and gallery.** `ComponentAuditShell`, `ColorTestingMatrix` and `AppStories` move to the gallery (5.2), and the
   149 audit files become stories. **Recommendation: yes**, as 4.11 says.
10. **Unused web components.** `ComponentShowcase` has no importer. `BlogOgCard` and `DocsOgCard` have no static importer,
    so check the OG route first. **Recommendation:** delete `ComponentShowcase` after one check; keep the OG cards as site
    Domain.

### Other (lower priority)

- **Site Domain.** `NewsletterSignup`, `Turnstile` and the OG cards stay as site Domain (4.11). **Recommendation: keep.**
- **Replace-first order.** Replace the 57 copies before promoting, so each promotion lands on one consumer set.
  **Recommendation:** Phase 5 tier order is Replace, then Promote, then Shell.
- **Count discrepancy.** The 4.11 inventory counts (47, 31, 45) miss private helpers and `*Route` wrappers. **Recommendation:**
  use this file's counts (53, 40, 46) as the baseline.
