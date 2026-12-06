import type { BaseBlock } from "./blocks";

export type Localized<T = string> = Record<string, T>;

export type EntryStatus = "draft" | "scheduled" | "published" | "archived";

/** The collections a page belongs to (migration 0016). Each collection has its own page types. */
export type PageCollection = "wiki" | "blog" | "docs" | "legal";

export interface PageMetadata {
  id: string;
  slug: string;
  type: string;
  templateId?: string | null;
  templateVersion?: number;
  title: Localized;
  description?: Localized;
  tags?: Localized[];
  authorIds?: string[];
  status?: EntryStatus;
  scheduledAt?: Date | null;
  publishedVersionId?: string | null;
  postedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
  isTrashed?: boolean;
  trashedAt?: Date | null;
}

export interface PageContent<P = Record<string, any>> {
  blocks: BaseBlock[];
  properties: P;
}
