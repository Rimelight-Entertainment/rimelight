import type { InferThemeProps } from "../../resolver";
import type { RLPackageManagersTheme } from "../../themes.generated";

export type CommandType = "add" | "create" | "dlx" | "exec" | "install" | "remove" | "run";

/** Command templates for one manager. `dev` is the flag used by `add` with `dev`. */
export type ManagerCommands = Partial<Record<CommandType, string>> & { dev: string };

/** Options that shape the rendered command line. */
export interface CommandOptions {
  pkg?: string | undefined;
  dev?: boolean | undefined;
  args?: string | undefined;
  comment?: string | undefined;
  prefix?: string | undefined;
}

/**
 * Package manager tabs props. `@status stable`.
 */
export type RLPackageManagersProps = InferThemeProps<typeof RLPackageManagersTheme> & {
  /**
   * Package name(s) appended to the command.
   * @default undefined
   */
  pkg?: string;

  /**
   * Command to render for every manager.
   * @default "add"
   */
  type?: CommandType;

  /**
   * Adds the dev flag to `add` commands.
   * @default false
   */
  dev?: boolean;

  /**
   * Extra arguments appended to the command.
   * @default undefined
   */
  args?: string;

  /**
   * Comment line rendered above the command. `{PKG}` is replaced by the manager name.
   * @default undefined
   */
  comment?: string;

  /**
   * Text prepended to the command.
   * @default undefined
   */
  prefix?: string;

  /**
   * Managers to show, in order.
   * @default ["npm", "pnpm", "yarn", "deno", "bun", "vp"]
   */
  managers?: Manager[];
  /**
   * Called when the copy button is pressed, with the command shown. The native app writes it to the clipboard.
   */
  onCopy?: ((command: string) => void) | undefined;
};

// BEGIN GENERATED from spec/components/PackageManagers.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `PackageManagers`, generated from spec/components/PackageManagers.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
/**
 */
export type Manager = "npm" | "pnpm" | "yarn" | "deno" | "bun" | "vp";

export interface PackageManagersProps {
  /**
   * Package name(s) appended to the command.
   * @default null
   */
  pkg?: string | undefined;
  /**
   * Command to render for every manager.
   * @default "add"
   */
  type?: string | undefined;
  /**
   * Adds the dev flag to `add` commands.
   * @default false
   */
  dev?: boolean | undefined;
  /**
   * Extra arguments appended to the command.
   * @default null
   */
  args?: string | undefined;
  /**
   * Comment line rendered above the command. `{PKG}` is replaced by the manager name.
   * @default null
   */
  comment?: string | undefined;
  /**
   * Text prepended to the command.
   * @default null
   */
  prefix?: string | undefined;
  /**
   * Managers to show, in order.
   * @default null
   */
  managers?: Manager[] | undefined;
  /**
   * Called when the copy button is pressed, with the command shown. The native app writes it to the clipboard.
   */
  onCopy?: ((command: string) => void) | undefined;
}
// END GENERATED from spec/components/PackageManagers.json
