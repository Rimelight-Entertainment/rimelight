import type { InferThemeProps } from "../../resolver";
import type { RLTableOfContentsTheme } from "../../themes.generated";

export interface TableOfContentsConfig {
  /**
   * Shallowest heading level to include.
   * @default 2
   */
  minHeadingLevel?: number | undefined;
  /**
   * Deepest heading level to include.
   * @default 3
   */
  maxHeadingLevel?: number | undefined;
}

export type RLTableOfContentsProps = InferThemeProps<typeof RLTableOfContentsTheme> & {
  /**
   * Headings to list, in document order.
   */
  headings: TableOfContentsHeading[];
  /**
   * `false` hides the table of contents entirely. An object bounds the heading levels.
   * @default undefined
   */
  tableOfContents?: false | TableOfContentsConfig | undefined;
  /**
   * Render as a collapsible dropdown (`<details>`/`<summary>`) with a scrollable list and a built-in
   * bottom gap. Intended for small-screen / mobile contexts.
   * @default false
   */
  collapsible?: boolean | undefined;
};

// BEGIN GENERATED from spec/components/TableOfContents.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `TableOfContents`, generated from spec/components/TableOfContents.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface TableOfContentsProps {
  /**
   * Headings to list, in document order.
   * @default null
   */
  headings?: TableOfContentsHeading[] | undefined;
  /**
   * `false` hides the table of contents entirely. An object bounds the heading levels.
   * @default null
   */
  tableOfContents?: string | undefined;
  /**
   * Render as a collapsible dropdown (`<details>`/`<summary>`) with a scrollable list and a built-in bottom gap. Intended for small-screen / mobile contexts.
   * @default false
   */
  collapsible?: boolean | undefined;
}

export interface TableOfContentsHeading {
  /**
   * Heading level, 1 to 6.
   */
  depth: number;
  /**
   * Anchor id of the heading.
   */
  slug: string;
  /**
   * Heading text.
   */
  text: string;
}
// END GENERATED from spec/components/TableOfContents.json
