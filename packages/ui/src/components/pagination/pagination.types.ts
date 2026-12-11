import type { InferThemeProps } from "../../resolver";
import type { RLPaginationTheme } from "../../themes.generated";

export type RLPaginationProps = InferThemeProps<typeof RLPaginationTheme> & {
  /**
   * The current page (1-indexed). Setting it makes the component controlled.
   */
  page?: number | undefined;
  /**
   * Total number of pages.
   * @default 1
   */
  totalPages?: number | undefined;
  /**
   * Called with the next page number when the user selects a page.
   */
  onUpdateValue?: ((page: number) => void) | undefined;
};

// BEGIN GENERATED from spec/components/Pagination.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Pagination`, generated from spec/components/Pagination.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface PaginationProps {
  /**
   * Current page, 1-based. Controlled: bind with `onUpdatePage`.
   * @default 1
   */
  page?: number | undefined;
  /**
   * Number of pages.
   * @default 1
   */
  totalPages?: number | undefined;
  /**
   * The user chose a page.
   */
  onUpdatePage?: ((page: number) => void) | undefined;
}
// END GENERATED from spec/components/Pagination.json
