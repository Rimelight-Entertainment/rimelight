import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { ButtonWebProps } from "../button/button.types";
import type { RLPageSectionTheme } from "../../themes.generated";

/** Page section props. */
export type RLPageSectionProps = Omit<
  InferThemeProps<typeof RLPageSectionTheme>,
  "layout" | "ctaVariant" | "orientation" | "contentVisibility" | "hasHeadline" | "hasTitle"
> & {
  /** Section layout. @default "default" */
  layout?: "default" | "hero" | "cta";
  /** Surface treatment used when `layout` is `"cta"`. @default "solid" */
  ctaVariant?: "solid" | "outline" | "soft" | "subtle" | "ghost";
  /** Eyebrow text rendered above the title. */
  headline?: string;
  /** Icon name rendered in the leading slot position. */
  icon?: string;
  /** Section title. Rendered as an `h1` in the hero layout and an `h2` otherwise. */
  title?: string;
  /** Section description rendered below the title. */
  description?: string;
  /** Links rendered in the footer. */
  links?: ButtonWebProps[];
  /** Arrangement of the header and body. @default "vertical" */
  orientation?: "vertical" | "horizontal";
  /** Places the wrapper after the body on the default and cta layouts, and before it on hero. */
  reverse?: boolean;
  /** Skips rendering of offscreen content with `content-visibility: auto`. */
  contentVisibility?: "auto";
  /** Intrinsic size used while offscreen content is skipped, such as `"auto 500px"`. */
  containIntrinsicSize?: string;
  /** Replaces the background layer. */
  backgroundSlot?: SlotRenderer;
  /** Replaces the whole header block, including the default leading, title, and description. */
  headerSlot?: SlotRenderer;
  /** Replaces the leading icon. */
  leadingSlot?: SlotRenderer;
  /** Replaces the title text. */
  titleSlot?: SlotRenderer;
  /** Replaces the description text. */
  descriptionSlot?: SlotRenderer;
  /** Content rendered between the header and the footer. */
  bodySlot?: SlotRenderer;
  /** Replaces the footer, including `links` and `actionSlot`. */
  footerSlot?: SlotRenderer;
  /** Content rendered after `links` in the footer. */
  actionSlot?: SlotRenderer;
  style?: never;
};

// BEGIN GENERATED from spec/components/PageSection.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `PageSection`, generated from spec/components/PageSection.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface PageSectionProps {
  /**
   * Section layout. @default "default"
   * @default null
   */
  layout?: "default" | "hero" | "cta" | undefined;
  /**
   * Surface treatment used when `layout` is `"cta"`. @default "solid"
   * @default null
   */
  ctaVariant?: "solid" | "outline" | "soft" | "subtle" | "ghost" | undefined;
  /**
   * Eyebrow text rendered above the title.
   * @default null
   */
  headline?: string | undefined;
  /**
   * Icon name rendered in the leading slot position.
   * @default null
   */
  icon?: string | undefined;
  /**
   * Section title. Rendered as an `h1` in the hero layout and an `h2` otherwise.
   * @default null
   */
  title?: string | undefined;
  /**
   * Section description rendered below the title.
   * @default null
   */
  description?: string | undefined;
  /**
   * Links rendered in the footer.
   * @default null
   */
  links?: import("../button/button.types").ButtonProps[] | undefined;
  /**
   * Arrangement of the header and body. @default "vertical"
   * @default null
   */
  orientation?: "vertical" | "horizontal" | undefined;
  /**
   * Places the wrapper after the body on the default and cta layouts, and before it on hero.
   * @default null
   */
  reverse?: boolean | undefined;
  /**
   * Skips rendering of offscreen content with `content-visibility: auto`.
   * @default null
   */
  contentVisibility?: "auto" | undefined;
  /**
   * Intrinsic size used while offscreen content is skipped, such as `"auto 500px"`.
   * @default null
   */
  containIntrinsicSize?: string | undefined;
  /**
   * @default false
   */
  hasHeadline?: boolean | undefined;
  /**
   * @default false
   */
  hasTitle?: boolean | undefined;
  /**
   * Web only: A CSS style object: the root element is styled by the theme, so Slint has no equivalent.
   * @default null
   */
  style?: string | undefined;
  /**
   * Replaces the background layer.
   */
  backgroundSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the whole header block, including the default leading, title, and description.
   */
  headerSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the leading icon.
   */
  leadingSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the title text.
   */
  titleSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the description text.
   */
  descriptionSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Content rendered between the header and the footer.
   */
  bodySlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Replaces the footer, including `links` and `actionSlot`.
   */
  footerSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Content rendered after `links` in the footer.
   */
  actionSlot?: import("@solidjs/web").JSX.Element | undefined;
}
// END GENERATED from spec/components/PageSection.json
