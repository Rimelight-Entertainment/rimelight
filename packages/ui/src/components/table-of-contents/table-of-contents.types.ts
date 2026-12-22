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
  /**
   * Shallowest heading level to list. The `tableOfContents` config wins when it sets one.
   * @default 2
   */
  minHeadingLevel?: number | undefined;
  /**
   * Deepest heading level to list. The `tableOfContents` config wins when it sets one.
   * @default 3
   */
  maxHeadingLevel?: number | undefined;
  /**
   * Slug of the heading the reader is at, drawn as the selected row. Empty uses the row the scroll position finds.
   * @default ""
   */
  activeSlug?: string | undefined;
  /**
   * A heading was chosen. The anchor link does the scroll itself; this only reports the slug.
   */
  onSelected?: ((slug: string) => void) | undefined;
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
  tableOfContents?: boolean | undefined;
  /**
   * Render as a collapsible dropdown (`<details>`/`<summary>`) with a scrollable list and a built-in bottom gap. Intended for small-screen / mobile contexts.
   * @default false
   */
  collapsible?: boolean | undefined;
  /**
   * Shallowest heading level to list. The web takes it from the `tableOfContents` config; Slint has it as its own prop.
   * @default 2
   */
  minHeadingLevel?: number | undefined;
  /**
   * Deepest heading level to list. The web takes it from the `tableOfContents` config; Slint has it as its own prop.
   * @default 3
   */
  maxHeadingLevel?: number | undefined;
  /**
   * Slug of the heading the reader is at, drawn as the selected row. The web finds it from the scroll position; Slint is given it by the app.
   * @default ""
   */
  activeSlug?: string | undefined;
  /**
   * A heading was chosen. The web's anchor link does this by itself; Slint has no anchors, so the app scrolls to the slug.
   */
  onSelected?: ((slug: string) => void) | undefined;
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
