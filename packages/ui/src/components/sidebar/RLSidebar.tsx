import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, Show } from "solid-js";
import type {
  RLSidebarProps,
  SidebarBadge,
  SidebarItem,
  SidebarItemListProps,
  SidebarRowContext,
} from "./sidebar.types";
import { RLSidebarTheme } from "../../themes.generated";
import { RLBadge } from "../badge/RLBadge";
import { RLIcon } from "../icon/RLIcon";
import { RLButton } from "../button/RLButton";
import { RLAvatar } from "../avatar/RLAvatar";
import { RLLink } from "../link/RLLink";
import { uiT } from "../../locale";

function hasActiveChild(item: SidebarItem): boolean {
  if (item.active) return true;
  return (item.children ?? []).some((c) => hasActiveChild(c));
}

function normalizeBadge(badge: SidebarItem["badge"]): Required<SidebarBadge> | null {
  if (!badge) return null;
  if (typeof badge === "string") {
    return { label: badge, color: "primary", variant: "soft" };
  }
  return {
    label: badge.label,
    color: badge.color ?? "primary",
    variant: badge.variant ?? "soft",
  };
}

const STATUS_COLOR: Record<string, string> = {
  ok: "var(--rl-success-500)",
  attention: "var(--rl-warning-500)",
  failed: "var(--rl-error-500)",
  idle: "var(--rl-neutral-400)",
};

const SidebarItemList = (props: SidebarItemListProps): JSX.Element => {
  const isTop = () => props.depth === 1;
  const extra = () => props.ctx.extra();
  const cls = (c: string | undefined) => (extra() ? `${c ?? ""} ${extra()}` : c);

  return (
    <div class={props.itemClasses.itemsContainer}>
      <For each={props.items}>
        {(item) => {
          const index = () => props.ctx.indexOf(item);
          const hasChildren = () => (item.children?.length ?? 0) > 0;
          const kind = () => item.kind ?? "page";
          const isActive = () => item.active || hasActiveChild(item);
          const isCurrent = () => isActive() || props.ctx.selected() === index();
          const [toggled, setToggled] = createSignal<boolean | undefined>(undefined);
          const detailsOpen = () => toggled() ?? item.open ?? isActive();
          const badge = () => normalizeBadge(item.badge);
          // Pinned and group rows are sub-rows even at the top level.
          const subRow = () => !isTop() || kind() === "pinned" || kind() === "group";
          const linkClass = () =>
            cls(subRow() ? props.itemClasses.subItemLink : props.itemClasses.itemLink);
          const iconClass = () =>
            cls(subRow() ? props.itemClasses.subItemIcon : props.itemClasses.itemIcon);
          const summaryClass = () =>
            cls(subRow() ? props.itemClasses.subItemLink : props.itemClasses.itemSummary);
          const hasLeading = () => item.leading !== undefined && item.leading !== "none";
          const openInNewTab = () => {
            props.ctx.onOpenedInNewTab(index());
            window.open(item.href ?? "#", "_blank", "noopener");
          };

          // The visual shared by a leaf row and a collapsible summary: icon or leading visual, label, status, counts.
          const rowContent = () => (
            <>
              <Show
                when={hasLeading()}
                fallback={
                  <Show when={item.icon}>
                    {(icon) => <RLIcon name={icon()} class={iconClass()} />}
                  </Show>
                }
              >
                <span
                  data-slot="leading"
                  data-leading={item.leading}
                  data-private={item.private ? "" : undefined}
                  class={iconClass()}
                >
                  <Show when={item.image} fallback={item.initials ?? ""}>
                    {(src) => <RLAvatar src={src()} alt="" class={props.itemClasses.image} />}
                  </Show>
                  <Show when={item.private}>
                    <RLIcon name="lock" class={iconClass()} data-slot="private" />
                  </Show>
                </span>
              </Show>
              <span
                data-slot="item-text"
                class={[props.itemClasses.itemText, item.bold ? props.itemClasses.bold : undefined]}
              >
                {item.label}
              </span>
              <Show when={item.status && item.status !== "none"}>
                <span
                  data-slot="status"
                  data-status={item.status}
                  class={props.itemClasses.itemBadge}
                >
                  <span
                    aria-hidden="true"
                    class={props.itemClasses.statusDot}
                    style={{ "--rl-status": STATUS_COLOR[item.status ?? "idle"] }}
                  />
                  {uiT(`sidebar.status.${item.status}`)}
                </span>
              </Show>
              <Show when={(item.people ?? 0) > 0}>
                <span data-slot="people" class={props.itemClasses.itemBadge}>
                  {item.people}
                </span>
              </Show>
              <Show when={(item.count ?? 0) > 0}>
                <RLBadge
                  variant="soft"
                  color="primary"
                  size="sm"
                  class={props.itemClasses.itemBadge}
                  data-slot="item-count"
                >
                  {item.count}
                </RLBadge>
              </Show>
              <Show when={badge()}>
                {(b) => (
                  <RLBadge
                    variant={b().variant}
                    color={b().color}
                    size="sm"
                    class={props.itemClasses.itemBadge}
                    data-slot="item-badge"
                  >
                    {b().label}
                  </RLBadge>
                )}
              </Show>
            </>
          );

          return (
            <div
              class={isTop() ? props.itemClasses.item : undefined}
              data-slot={isTop() ? "item" : undefined}
              data-kind={kind()}
            >
              <Show
                when={hasChildren()}
                fallback={
                  <Show
                    when={kind() !== "heading"}
                    fallback={
                      <div class={[summaryClass(), props.itemClasses.caps]} data-slot="heading">
                        <span data-slot="item-text" class={props.itemClasses.itemText}>
                          {item.label}
                        </span>
                      </div>
                    }
                  >
                    <RLLink
                      localize={false}
                      href={item.href ?? "#"}
                      class={linkClass()}
                      data-active-item={isCurrent() ? "" : undefined}
                      aria-current={isCurrent() ? "page" : undefined}
                      onClick={(e: MouseEvent) => {
                        if (e.ctrlKey || e.metaKey) {
                          e.preventDefault();
                          openInNewTab();
                          return;
                        }
                        props.ctx.onActivated(index());
                      }}
                      onAuxClick={(e: MouseEvent) => {
                        if (e.button !== 1) return;
                        e.preventDefault();
                        openInNewTab();
                      }}
                    >
                      {rowContent()}
                    </RLLink>
                  </Show>
                }
              >
                <details
                  open={detailsOpen()}
                  class={props.itemClasses.itemDetails}
                  onToggle={(e) => {
                    const open = e.currentTarget.open;
                    if (open !== detailsOpen()) {
                      setToggled(open);
                      props.ctx.onToggled(index());
                    }
                  }}
                >
                  <summary
                    class={summaryClass()}
                    data-active-item={isCurrent() ? "" : undefined}
                    data-slot="item-summary"
                  >
                    {rowContent()}
                    <RLIcon
                      name="chevron-right"
                      class={props.itemClasses.itemChevron}
                      data-open={detailsOpen() ? "" : undefined}
                    />
                  </summary>
                  <div
                    class={
                      isTop() ? props.itemClasses.itemChildren : props.itemClasses.subItemChildren
                    }
                  >
                    <SidebarItemList
                      items={item.children ?? []}
                      depth={props.depth + 1}
                      itemClasses={props.itemClasses}
                      ctx={props.ctx}
                    />
                  </div>
                </details>
              </Show>
            </div>
          );
        }}
      </For>
    </div>
  );
};

const OMIT_KEYS = [
  "items",
  "logo",
  "side",
  "collapsible",
  "layout",
  "headerSlot",
  "footerSlot",
  "depth",
  "itemClasses",
  "title",
  "icon",
  "selected",
  "backRow",
  "showCollapse",
  "switcher",
  "projects",
  "projectKey",
  "projectImage",
  "projectHasImage",
  "projectInitials",
  "switcherListLabel",
  "switcherFilterLabel",
  "switcherSwitchLabel",
  "onBackClicked",
  "onProjectFilterChanged",
  "onProjectPicked",
  "onProjectCreateRequested",
  "onActivated",
  "onOpenedInNewTab",
  "onCollapseClicked",
  "onToggled",
] as const;

export const RLSidebar = (props: RLSidebarProps): JSX.Element => {
  const { Tag, classes, rest, slots, children, theme } = RLSidebarTheme.setup(props, {
    as: "aside",
    omit: OMIT_KEYS,
    slots: ["headerSlot", "footerSlot"] as const,
  });

  const [offcanvasOpen, setOffcanvasOpen] = createSignal(false);
  let switcherRef: HTMLDetailsElement | undefined;

  // Pre-order index of every item: `selected`, `activated`, `toggled` and `openedInNewTab` report it.
  const indexMap = createMemo(() => {
    const map = new Map<SidebarItem, number>();
    let next = 0;
    const walk = (items: SidebarItem[]) => {
      for (const item of items) {
        map.set(item, next++);
        walk(item.children ?? []);
      }
    };
    walk(props.items ?? []);
    return map;
  });

  const ctx: SidebarRowContext = {
    indexOf: (item) => indexMap().get(item) ?? -1,
    selected: () => props.selected ?? -1,
    extra: () => props.itemClasses ?? "",
    onActivated: (index) => props.onActivated?.(index),
    onToggled: (index) => props.onToggled?.(index),
    onOpenedInNewTab: (index) => props.onOpenedInNewTab?.(index),
  };

  const currentName = () =>
    (props.projects ?? []).find((p) => p.key === props.projectKey)?.name ?? "";

  const collapseFixed = () => {
    setOffcanvasOpen((open) => !open);
    props.onCollapseClicked?.();
  };

  const switcherHeader = () => (
    <details ref={(el: HTMLDetailsElement) => (switcherRef = el)} data-slot="switcher">
      <summary
        class={classes().logoWrapper}
        data-slot="switcher-trigger"
        aria-label={`${props.switcherSwitchLabel ?? "Switch project"} ${currentName()}`}
      >
        <Show
          when={props.projectHasImage}
          fallback={
            <span class={classes().logoIcon} data-slot="switcher-initials">
              {props.projectInitials ?? ""}
            </span>
          }
        >
          <RLAvatar src={props.projectImage} alt="" class={classes().logoIcon} />
        </Show>
        <span class={classes().logoText}>{currentName()}</span>
        <RLIcon name="chevron-down" class={classes().toggleIcon} />
      </summary>
      <div data-slot="switcher-panel">
        <input
          type="search"
          data-slot="switcher-filter"
          placeholder={props.switcherFilterLabel ?? "Filter projects"}
          aria-label={props.switcherFilterLabel ?? "Filter projects"}
          onInput={(e) => props.onProjectFilterChanged?.(e.currentTarget.value)}
        />
        <ul data-slot="switcher-list" aria-label={props.switcherListLabel ?? "Projects"}>
          <For each={props.projects ?? []}>
            {(project) => (
              <li>
                <RLButton
                  variant="unstyled"
                  type="button"
                  class={classes().itemLink}
                  aria-current={project.key === props.projectKey ? "true" : undefined}
                  onClick={() => {
                    if (switcherRef) switcherRef.open = false;
                    props.onProjectPicked?.(project.key ?? "");
                  }}
                >
                  <Show
                    when={project.hasImage}
                    fallback={<span class={classes().itemIcon}>{project.initials ?? ""}</span>}
                  >
                    <RLAvatar src={project.image} alt="" class={classes().itemIcon} />
                  </Show>
                  <span class={classes().itemText}>{project.name}</span>
                </RLButton>
              </li>
            )}
          </For>
          <li>
            <RLButton
              variant="unstyled"
              type="button"
              class={classes().itemLink}
              data-slot="switcher-create"
              onClick={() => props.onProjectCreateRequested?.()}
            >
              <RLIcon name="plus" class={classes().itemIcon} />
              <span class={classes().itemText}>{uiT("sidebar.createProject")}</span>
            </RLButton>
          </li>
        </ul>
      </div>
    </details>
  );

  return (
    <>
      <Tag
        class={classes().root}
        data-slot="root"
        data-theme={theme()}
        data-sidebar
        data-open={offcanvasOpen() ? "" : undefined}
        {...rest}
      >
        <Show when={props.backRow}>
          <div data-slot="back-row" class={classes().header}>
            <RLButton
              type="button"
              variant="ghost"
              color="neutral"
              icon="arrow-left"
              aria-label={uiT("sidebar.back")}
              data-slot="back"
              onClick={() => props.onBackClicked?.()}
            />
          </div>
        </Show>

        <div class={classes().header} data-slot="header">
          <Show
            when={slots.headerSlot()}
            fallback={
              <Show
                when={props.switcher}
                fallback={
                  <Show
                    when={props.logo}
                    fallback={
                      <Show when={props.title || props.icon}>
                        <span data-slot="title" class={classes().logoWrapper}>
                          <Show when={props.icon}>
                            {(icon) => <RLIcon name={icon()} class={classes().logoIcon} />}
                          </Show>
                          <span class={classes().logoText}>{props.title}</span>
                        </span>
                      </Show>
                    }
                  >
                    <span data-slot="logo-wrapper" class={classes().logoWrapper}>
                      <RLIcon name="layers" class={classes().logoIcon} />
                      <span class={classes().logoText}>{props.logo}</span>
                    </span>
                  </Show>
                }
              >
                {switcherHeader()}
              </Show>
            }
          >
            {slots.headerSlot()}
          </Show>

          <Show when={props.collapsible === "icon" && props.showCollapse !== false}>
            <RLButton
              type="button"
              variant="ghost"
              color="neutral"
              icon="panel-left"
              aria-label={uiT("sidebar.collapse")}
              data-slot="collapse"
              onClick={() => props.onCollapseClicked?.()}
            />
          </Show>
        </div>

        <div class={classes().content} data-slot="content">
          <Show
            when={children()}
            fallback={
              <SidebarItemList
                items={props.items ?? []}
                depth={props.depth ?? 1}
                itemClasses={classes()}
                ctx={ctx}
              />
            }
          >
            {children()}
          </Show>
        </div>

        <Show when={slots.footerSlot()}>
          <div class={classes().footer} data-slot="footer">
            {slots.footerSlot()}
          </div>
        </Show>
      </Tag>

      <Show when={props.collapsible === "offcanvas"}>
        <RLButton
          type="button"
          data-sidebar-toggle
          class={classes().toggleButton}
          aria-label={uiT("sidebar.toggle")}
          aria-expanded={offcanvasOpen() ? "true" : "false"}
          onClick={collapseFixed}
        >
          <RLIcon name="panel-left" class={classes().toggleIcon} />
        </RLButton>
      </Show>
    </>
  );
};
