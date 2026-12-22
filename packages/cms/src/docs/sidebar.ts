import type {
  DocsConfig,
  DocsSidebarItem,
  DocsSidebarScope,
  SidebarBadge,
  SidebarItem,
} from "./config";
import { defaultDocsConfig } from "./config";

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

export interface ResolvedScope {
  id: string;
  label: string;
  href: string;
  icon?: string | undefined;
  active?: boolean | undefined;
}

function formatDocsUrl(
  href: string,
  locale: string,
  activeVersion?: string,
  includeVersionInUrl?: boolean,
): string {
  let url = href.replace("{locale}", locale);
  if (activeVersion && includeVersionInUrl) {
    if (url.includes(`/${activeVersion}/`) || url.endsWith(`/${activeVersion}`)) {
      return url;
    }
    const docsPattern = new RegExp(`(/${locale}/docs)(/|$)`);
    const companyDocsPattern = new RegExp(`(/${locale}/company/docs)(/|$)`);

    if (companyDocsPattern.test(url)) {
      url = url.replace(companyDocsPattern, `$1/${activeVersion}$2`);
    } else if (docsPattern.test(url)) {
      url = url.replace(docsPattern, `$1/${activeVersion}$2`);
    }

    url = url.replace(/\/{2,}/g, "/");
  }
  return url;
}

function findFirstHref(
  items: DocsSidebarItem[],
  locale: string,
  activeVersion?: string,
  includeVersionInUrl?: boolean,
): string | undefined {
  for (const item of items) {
    if (item.href) return formatDocsUrl(item.href, locale, activeVersion, includeVersionInUrl);
    const childItems = item.children;
    if (childItems) {
      const found = findFirstHref(childItems, locale, activeVersion, includeVersionInUrl);
      if (found) return found;
    }
  }
  return undefined;
}

function getScopePrefix(
  items: SidebarItem[],
  locale: string,
  activeVersion?: string,
  includeVersionInUrl?: boolean,
): string {
  const allHrefs: string[] = [];

  function collect(item: DocsSidebarItem) {
    if (item.href)
      allHrefs.push(formatDocsUrl(item.href, locale, activeVersion, includeVersionInUrl));
    const childItems = item.children;
    if (childItems) childItems.forEach(collect);
  }

  items.forEach(collect);
  if (allHrefs.length === 0) return "";

  const parts = allHrefs.map((h) => h.split("/").filter(Boolean));
  let commonLen = 0;
  const firstPart = parts[0];
  if (!firstPart) return "";
  for (let i = 0; i < firstPart.length; i++) {
    if (parts.every((p) => p[i] === firstPart[i])) commonLen++;
    else break;
  }

  return "/" + firstPart.slice(0, commonLen).join("/") + "/";
}

function hasPath(
  items: DocsSidebarItem[],
  locale: string,
  normPath: string,
  activeVersion?: string,
  includeVersionInUrl?: boolean,
): boolean {
  for (const item of items) {
    if (
      item.href &&
      formatDocsUrl(item.href, locale, activeVersion, includeVersionInUrl)
        .replace(/\/$/, "")
        .toLowerCase() === normPath
    ) {
      return true;
    }
    const childItems = item.children;
    if (childItems && hasPath(childItems, locale, normPath, activeVersion, includeVersionInUrl)) {
      return true;
    }
  }
  return false;
}

export async function getDocsSidebar(
  config?: DocsConfig | any[] | null,
  locale = "en",
  currentPath = "",
  activeVersion?: string,
  includeVersionInUrl?: boolean,
): Promise<{
  items: DocsSidebarNode[];
  scopes: ResolvedScope[];
  activeScope?: ResolvedScope | undefined;
}> {
  let resolvedConfig: DocsConfig;
  if (!config) {
    resolvedConfig = defaultDocsConfig;
  } else if (Array.isArray(config)) {
    resolvedConfig = { sidebar: config };
  } else {
    resolvedConfig = config;
  }

  const normPath = currentPath.replace(/\/$/, "").toLowerCase();

  const sidebarScopes: DocsSidebarScope[] = Array.isArray(resolvedConfig.sidebar)
    ? resolvedConfig.sidebar.filter(
        (item): item is DocsSidebarScope => "id" in item || "scopes" in item,
      )
    : resolvedConfig.sidebar?.scopes || [];

  const scopes: ResolvedScope[] = sidebarScopes.map((scope) => {
    const id = scope.id || scope.label;
    let href = scope.href || "";
    if (!href && scope.items && scope.items.length > 0) {
      href = findFirstHref(scope.items, locale, activeVersion, includeVersionInUrl) || "";
    }
    return {
      id,
      label: scope.label,
      href: formatDocsUrl(href, locale, activeVersion, includeVersionInUrl),
      icon: scope.icon,
    };
  });

  const scopePrefixes: string[] = sidebarScopes.map((scope) =>
    scope.items ? getScopePrefix(scope.items, locale, activeVersion, includeVersionInUrl) : "",
  );

  let activeScope = scopes.find((s) => normPath === s.href.replace(/\/$/, "").toLowerCase());
  if (!activeScope) {
    for (let i = 0; i < sidebarScopes.length; i++) {
      const scope = sidebarScopes[i];
      if (
        scope &&
        scope.items &&
        hasPath(scope.items, locale, normPath, activeVersion, includeVersionInUrl)
      ) {
        activeScope = scopes[i];
        break;
      }
    }
  }
  if (!activeScope) {
    const sorted = [...scopePrefixes.entries()]
      .filter(([, p]) => p)
      .toSorted(([, a], [, b]) => b.length - a.length);
    for (const [i] of sorted) {
      const prefix = scopePrefixes[i];
      if (prefix && normPath.startsWith(prefix.toLowerCase())) {
        activeScope = scopes[i];
        break;
      }
    }
  }
  if (!activeScope && scopes.length > 0) {
    activeScope = scopes[0];
  }
  if (activeScope) activeScope.active = true;

  const sidebarConfig = sidebarScopes.find(
    (item) => activeScope && (item.id === activeScope.id || item.label === activeScope.id),
  );

  const items = sidebarConfig?.items || [];

  async function resolveItem(item: DocsSidebarItem): Promise<DocsSidebarNode[]> {
    const resolved: DocsSidebarNode = {
      label: item.label || "",
      href: item.href
        ? formatDocsUrl(item.href, locale, activeVersion, includeVersionInUrl)
        : undefined,
      icon: item.icon,
      badge: item.badge,
      collapsed: item.collapsed,
    };

    if (resolved.href) {
      resolved.active = normPath === resolved.href.replace(/\/$/, "").toLowerCase();
    }

    const childItems = item.children;
    if (childItems) {
      const children: DocsSidebarNode[] = [];
      const resolvedChildren = await Promise.all(childItems.map((child) => resolveItem(child)));
      for (const res of resolvedChildren) {
        children.push(...res);
      }
      resolved.children = children;
      if (!resolved.active) {
        resolved.active = children.some((c) => c.active);
      }
    }

    return [resolved];
  }

  const resolvedItems: DocsSidebarNode[] = [];
  const resolvedAllItems = await Promise.all(items.map((item) => resolveItem(item)));
  for (const res of resolvedAllItems) {
    resolvedItems.push(...res);
  }

  return { items: resolvedItems, scopes, activeScope };
}

export interface SurroundItems {
  prev: { label: string; href: string } | null | undefined;
  next: { label: string; href: string } | null | undefined;
}

export function getSurroundItems(sidebar: DocsSidebarNode[], currentPath: string): SurroundItems {
  const flatItems: { label: string; href: string }[] = [];

  function flatten(items: DocsSidebarNode[]) {
    for (const item of items) {
      if (item.href) flatItems.push({ label: item.label, href: item.href });
      if (item.children) flatten(item.children);
    }
  }

  flatten(sidebar);

  const normPath = currentPath.replace(/\/$/, "").toLowerCase();
  const currentIndex = flatItems.findIndex(
    (item) => item.href.replace(/\/$/, "").toLowerCase() === normPath,
  );

  return {
    prev: currentIndex > 0 ? flatItems[currentIndex - 1] : null,
    next:
      currentIndex >= 0 && currentIndex < flatItems.length - 1 ? flatItems[currentIndex + 1] : null,
  };
}
