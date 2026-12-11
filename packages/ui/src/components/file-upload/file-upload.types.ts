import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { RLFileUploadTheme } from "../../themes.generated";

export type RLFileUploadProps = Omit<
  InferThemeProps<typeof RLFileUploadTheme>,
  "title" | "onChange"
> & {
  /**
   * Accepted file types (e.g. 'image/*', 'application/pdf').
   * @default undefined
   */
  accept?: string | undefined;
  /**
   * Allows selecting multiple files.
   * @default false
   */
  multiple?: boolean | undefined;
  /**
   * Heading text inside the drop area. Falls back to a localized default.
   * @default uiT("file-upload.title")
   */
  title?: string | undefined;
  /**
   * Helper text shown under the title.
   * @default undefined
   */
  description?: string | undefined;
  /**
   * Icon name rendered inside the drop area. Ignored when `iconSlot` is set.
   * @default "cloud-upload"
   */
  icon?: string | undefined;
  /**
   * Called with the selected or dropped files whenever the selection changes.
   */
  onUpdateValue?: (files: File[]) => void;
  /**
   * Replaces the default icon.
   */
  iconSlot?: SlotRenderer;
};

// BEGIN GENERATED from spec/components/FileUpload.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `FileUpload`, generated from spec/components/FileUpload.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface FileUploadProps {
  /**
   * Accepted file types (e.g. 'image/*', 'application/pdf').
   * @default null
   */
  accept?: string | undefined;
  /**
   * Allows selecting multiple files.
   * @default false
   */
  multiple?: boolean | undefined;
  /**
   * Heading text inside the drop area. Falls back to a localized default.
   * @default null
   */
  title?: string | undefined;
  /**
   * Helper text shown under the title.
   * @default null
   */
  description?: string | undefined;
  /**
   * Icon name rendered inside the drop area. Ignored when `iconSlot` is set.
   * @default "cloud-upload"
   */
  icon?: string | undefined;
  /**
   * @default false
   */
  disabled?: boolean | undefined;
  /**
   * @default false
   */
  dragging?: boolean | undefined;
  /**
   * Replaces the default icon.
   */
  iconSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Called with the selected or dropped files whenever the selection changes.
   */
  onUpdateValue?: ((files: File[]) => void) | undefined;
}
// END GENERATED from spec/components/FileUpload.json
