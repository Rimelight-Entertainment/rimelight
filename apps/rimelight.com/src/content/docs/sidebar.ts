import type { SidebarBadge, SidebarItem } from "@rimelight/ui/components/sidebar/sidebar.types.ts";

/** A resolved docs navigation node. The docs tree is nested; RLSidebar takes the flat form. */
export interface DocsSidebarNode {
  label: string;
  href?: string | undefined;
  icon?: string | undefined;
  badge?: string | SidebarBadge | undefined;
  active?: boolean | undefined;
  children?: DocsSidebarNode[] | undefined;
  collapsed?: boolean | undefined;
}

/**
 * Flattens the nested docs tree into the pre-order list RLSidebar takes. Each row carries its
 * `depth`; top-level nodes with children are headings, nested ones are groups. A group's `open`
 * follows `collapsed`, and stays open while it holds the active page.
 */
export function toSidebarItems(items: DocsSidebarNode[], depth = 1): SidebarItem[] {
  const rows: SidebarItem[] = [];
  for (const item of items) {
    const hasChildren = item.children !== undefined;
    rows.push({
      label: item.label,
      href: item.href,
      icon: item.icon,
      badge: item.badge,
      active: item.active,
      depth,
      kind: hasChildren ? (depth === 1 ? "heading" : "group") : "page",
      open: hasChildren ? !item.collapsed || item.active === true : undefined,
    });
    if (item.children) rows.push(...toSidebarItems(item.children, depth + 1));
  }
  return rows;
}
