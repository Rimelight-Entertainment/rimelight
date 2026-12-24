export type Localized<T = string> = Record<string, T>;

export type EntryStatus = "draft" | "scheduled" | "published" | "archived";

/** The collections a page belongs to. Each collection has its own page types. */
export type PageCollection = "wiki" | "blog" | "docs" | "legal";
