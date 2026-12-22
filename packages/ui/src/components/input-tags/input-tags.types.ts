import type { InferThemeProps } from "../../resolver";
import type { RLInputTagsTheme } from "../../themes.generated";

export type RLInputTagsProps = InferThemeProps<typeof RLInputTagsTheme> & {
  /**
   * Tags to display. A string is used as both label and value.
   * @default []
   */
  items?: (string | TagItem)[];
  /**
   * Maximum number of tags rendered before the "+N more" counter.
   * @default 4
   */
  displayLimit?: number;
  /**
   * Renders a text input for adding tags.
   * @default false
   */
  hasInput?: boolean;
  /**
   * Form field name. Each tag is submitted as a hidden input with this name.
   * @default undefined
   */
  name?: string;
  /**
   * Placeholder of the add-tag input.
   * @default undefined (falls back to the localized "Add tag…")
   */
  placeholder?: string;
  /**
   * Called with the trimmed text when Enter is pressed in the add-tag input.
   * @default undefined
   */
  onAddTag?: (tag: string) => void;
};

// BEGIN GENERATED from spec/components/InputTags.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `InputTags`, generated from spec/components/InputTags.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface InputTagsProps {
  /**
   * Tags shown. Controlled with `onUpdateItems`.
   * @default []
   */
  items?: TagItem[] | undefined;
  /**
   * Tags shown before the overflow count.
   * @default 4
   */
  displayLimit?: number | undefined;
  /**
   * Shows the text entry field after the tags.
   * @default false
   */
  hasInput?: boolean | undefined;
  /**
   * Form field name for the tag values.
   * @default ""
   */
  name?: string | undefined;
  /**
   * Hint in the entry field. Empty uses the locale string.
   * @default ""
   */
  placeholder?: string | undefined;
  /**
   * Palette for tags.
   * @default "primary"
   */
  color?:
    | "neutral"
    | "primary"
    | "secondary"
    | "info"
    | "success"
    | "warning"
    | "error"
    | "commentary"
    | "ideation"
    | "source"
    | (string & {})
    | undefined;
  /**
   * Field height and text size.
   * @default "md"
   */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
  /**
   * Not editable.
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * Accessible name of the field.
   * @default ""
   */
  ariaLabel?: string | undefined;
  /**
   * Shown in place of the tags while there are none.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Fires when the user adds a tag.
   */
  onAdd?: ((tag: string) => void) | undefined;
  /**
   * Fires when tags are added or removed.
   */
  onUpdateItems?: ((items: TagItem[]) => void) | undefined;
}

export interface TagItem {
  /**
   * Visible text of the tag.
   */
  label: string;
  /**
   * Value of the tag. Defaults to the label when unset.
   */
  value?: string | undefined;
}
// END GENERATED from spec/components/InputTags.json
