export type BlockType =
  | "SectionBlock"
  | "ParagraphBlock"
  | "CalloutBlock"
  | "ImageBlock"
  | "CodeBlock"
  | "TableBlock"
  | "TabsBlock"
  | "TabItemBlock"
  | "StepsBlock"
  | "StepItemBlock"
  | "CardsBlock"
  | "CardBlock"
  | "FileTreeBlock"
  | "LivePreviewBlock"
  | "DividerBlock"
  | "QuoteBlock"
  | "EmbedBlock"
  | (string & {});

export interface BaseBlock {
  /**
   * Unique UUID v4 identifier
   */
  id: string;
  type: BlockType;

  /**
   * Structural Template Lock: If true, this block is a permanent template anchor and can NEVER be
   * deleted, reordered, or removed.
   */
  isTemplated?: boolean;

  /**
   * Property Content Lock: Controls whether block prop content can be edited. - boolean true: ALL
   * properties of this block are locked from editing. - string[]: Specific property keys locked
   * from editing (e.g. ["title", "disclaimer"]).
   */
  templatedProps?: boolean | string[];

  /** `internal` blocks are Space-internal: the website delivery API drops them for every reader. */
  visibility?: "public" | "internal";
  allowedRoles?: string[];
  requiredPermission?: string;
  props: Record<string, any>;
  children?: BaseBlock[];
}

export type HeadingLevel = 2 | 3 | 4 | 5 | 6;

/** The heading level of a section nested in `sectionDepth` sections: h2 at the top, h6 at most. */
export function calculateHeadingLevel(sectionDepth: number): HeadingLevel {
  const depth = Math.max(0, Math.floor(sectionDepth || 0));
  return Math.min(6, depth + 2) as HeadingLevel;
}

export type CalloutVariant =
  | "info"
  | "success"
  | "warning"
  | "error"
  | "commentary"
  | "ideation"
  | "source";

export interface FileTreeNode {
  name: string;
  isDir?: boolean;
  children?: FileTreeNode[];
  comment?: string;
}
