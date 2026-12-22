import type { JSX } from "@solidjs/web";
import type { InferThemeProps } from "../../resolver";
import type { SlotRenderer } from "../../types";
import type { ButtonWebProps } from "../button/button.types";
import type { RLCarouselTheme } from "../../themes.generated";

export interface CarouselItemContext<T = string> {
  /** The item being rendered (an image URL for a string item). */
  item: T;
  /** Zero-based index of the item. */
  index: number;
}

export interface CarouselAutoplayOptions {
  /** Delay in milliseconds between slide transitions. */
  delay?: number | undefined;
  /** Pause autoplay while the pointer is over the carousel. */
  stopOnMouseEnter?: boolean | undefined;
  /** Stop autoplay on reaching the last slide. */
  stopOnLastSnap?: boolean | undefined;
}

export interface CarouselAutoScrollOptions {
  /** Scroll speed in slides per second. */
  speed?: number | undefined;
}

export interface CarouselStateClassesOptions {
  /** Class name applied to the snapped slide. */
  snapped?: string | undefined;
  /** Class name applied to the snapped slide, alongside `snapped`. */
  inView?: string | undefined;
}

export type RLCarouselProps<T = string> = Omit<
  InferThemeProps<typeof RLCarouselTheme>,
  "children" | "fade" | "onSelect" | "ref"
> & {
  /**
   * Items, one slide each. A string item is an image URL; `itemSlot` draws any item. When omitted, `children` render the slides.
   */
  items?: T[] | undefined;

  /**
   * Places the arrows and dots inside the slides or outside them.
   * @default "outside"
   */
  controls?: "inside" | "outside" | undefined;

  /**
   * Button configuration for the previous arrow. Setting `prev` or `next` also shows the arrows.
   * @default { variant: 'link', color: 'neutral', size: 'md' }
   */
  prev?: Omit<ButtonWebProps, "href" | "to"> | undefined;

  /**
   * Icon name displayed in the previous arrow.
   * @default 'chevron-left'
   */
  prevIcon?: string | undefined;

  /**
   * Custom content rendered inside the previous arrow instead of `prevIcon`.
   */
  prevSlot?: SlotRenderer | undefined;

  /**
   * Button configuration for the next arrow. Setting `prev` or `next` also shows the arrows.
   * @default { variant: 'link', color: 'neutral', size: 'md' }
   */
  next?: Omit<ButtonWebProps, "href" | "to"> | undefined;

  /**
   * Icon name displayed in the next arrow.
   * @default 'chevron-right'
   */
  nextIcon?: string | undefined;

  /**
   * Custom content rendered inside the next arrow instead of `nextIcon`.
   */
  nextSlot?: SlotRenderer | undefined;

  /**
   * Display previous and next arrows to scroll the carousel.
   * @default false
   */
  arrows?: boolean | undefined;

  /**
   * Display dots to scroll to a specific slide.
   * @default false
   */
  hasDots?: boolean | undefined;

  /**
   * Enable autoplay, or pass an options object.
   * @default false
   */
  autoplay?: boolean | CarouselAutoplayOptions | undefined;

  /**
   * Milliseconds each slide stays on screen when autoplay is on. The `delay` option of `autoplay` overrides it.
   * @default 2000
   */
  autoplayDelay?: number | undefined;

  /**
   * Stop autoplay on the last slide. The `stopOnLastSnap` option of `autoplay` overrides it.
   * @default false
   */
  autoplayStopOnLastSnap?: boolean | undefined;

  /**
   * Enable continuous auto scroll, or pass an options object.
   * @default false
   */
  autoScroll?: boolean | CarouselAutoScrollOptions | undefined;

  /**
   * Slides per second when auto scroll is on. The `speed` option of `autoScroll` overrides it.
   * @default 0.5
   */
  autoScrollSpeed?: number | undefined;

  /**
   * Add state classes to slides: `snapped` on the active slide and `inView` on visible slides.
   * Pass an object to rename the classes.
   * @default false
   */
  stateClasses?: boolean | CarouselStateClassesOptions | undefined;

  /**
   * Cross-fade slides instead of sliding them.
   * @default false
   */
  fade?: boolean | undefined;

  /**
   * Navigate slides with the mouse wheel or trackpad.
   * @default false
   */
  wheelGestures?: boolean | undefined;

  /**
   * Number of slides to scroll on navigation.
   * @default 1
   */
  slidesToScroll?: number | undefined;

  /**
   * Drag distance in pixels before a drag gesture activates.
   * @default 10
   */
  dragThreshold?: number | undefined;

  /**
   * Wrap navigation from the last slide to the first and back.
   * @default false
   */
  loop?: boolean | undefined;

  /**
   * Transition duration in milliseconds.
   * @default 500
   */
  duration?: number | undefined;

  /**
   * Index of the initially selected slide.
   * @default 0
   */
  startIndex?: number | undefined;

  /**
   * Enable pointer dragging.
   * @default true
   */
  watchDrag?: boolean | undefined;

  /**
   * Enable keyboard navigation.
   * @default true
   */
  watchFocus?: boolean | undefined;

  /**
   * Static slide content.
   */
  children?: JSX.Element | undefined;

  /**
   * Renders each item (an image URL). Receives the URL and its index.
   */
  itemSlot?: SlotRenderer<CarouselItemContext<T>> | undefined;

  /**
   * Called with the selected index whenever the selected slide changes.
   */
  onSelect?: ((selectedIndex: number) => void) | undefined;

  /**
   * Receives a handle for programmatic navigation.
   */
  ref?: ((handle: CarouselHandle) => void) | undefined;
};

export interface CarouselHandle {
  scrollTo: (index: number) => void;
  next: () => void;
  prev: () => void;
  selectedIndex: () => number;
  slideCount: () => number;
  canScrollNext: () => boolean;
  canScrollPrev: () => boolean;
}

// BEGIN GENERATED from spec/components/Carousel.json (packages/design/generate.ts). Do not edit.
/**
 * Props of `Carousel`, generated from spec/components/Carousel.json.
 * Every prop is optional. An unset prop takes its `@default`.
 */
export interface CarouselProps<T = string> {
  /**
   * Items, one per slide. A string item is an image URL; the item slot draws any item.
   * @default null
   */
  items?: T[] | undefined;
  /**
   * Button configuration for the previous arrow. Setting `prev` or `next` also shows the arrows.
   * Web only: A button props object (variant, colour, size, aria-label). Slint's arrows are the Button component with the carousel's own styling, so the object has no Slint field.
   * @default null
   */
  prev?: import("../button/button.types").ButtonProps | undefined;
  /**
   * Icon name displayed in the previous arrow.
   * @default "chevron-left"
   */
  prevIcon?: string | undefined;
  /**
   * Button configuration for the next arrow. Setting `prev` or `next` also shows the arrows.
   * Web only: A button props object (variant, colour, size, aria-label). Slint's arrows are the Button component with the carousel's own styling, so the object has no Slint field.
   * @default null
   */
  next?: import("../button/button.types").ButtonProps | undefined;
  /**
   * Icon name displayed in the next arrow.
   * @default "chevron-right"
   */
  nextIcon?: string | undefined;
  /**
   * Places the arrows and dots inside the slides or outside them.
   * @default "outside"
   */
  controls?: "inside" | "outside" | undefined;
  /**
   * Display previous and next arrows to scroll the carousel.
   * @default false
   */
  arrows?: boolean | undefined;
  /**
   * Display dots to scroll to a specific slide.
   * @default false
   */
  hasDots?: boolean | undefined;
  /**
   * Enable autoplay, or pass an options object. Pauses while the pointer is over the carousel.
   * @default false
   */
  autoplay?: boolean | undefined;
  /**
   * Milliseconds each slide stays on screen when autoplay is on (the `delay` option; the options object wins when it sets one).
   * @default 2000
   */
  autoplayDelay?: number | undefined;
  /**
   * Stop autoplay on the last slide (the `stopOnLastSnap` option). Without it, autoplay returns to the first slide.
   * @default false
   */
  autoplayStopOnLastSnap?: boolean | undefined;
  /**
   * Enable continuous auto scroll, or pass an options object. Pauses while the pointer is over the carousel.
   * @default false
   */
  autoScroll?: boolean | undefined;
  /**
   * Slides per second when auto scroll is on (the `speed` option; 0.5 is one slide every 2 seconds).
   * @default 0.5
   */
  autoScrollSpeed?: number | undefined;
  /**
   * Add state classes to slides: `snapped` on the active slide and `inView` on visible slides. Pass an object to rename the classes.
   * Web only: CSS class names on the slides. Slint styles its slides through the theme slots and reports the selected slide through select.
   * @default false
   */
  stateClasses?: boolean | undefined;
  /**
   * Cross-fade slides instead of sliding them.
   * @default false
   */
  fade?: boolean | undefined;
  /**
   * Navigate slides with the mouse wheel or trackpad.
   * @default false
   */
  wheelGestures?: boolean | undefined;
  /**
   * Number of slides to scroll on navigation.
   * @default 1
   */
  slidesToScroll?: number | undefined;
  /**
   * Drag distance in pixels before a drag gesture activates.
   * @default 10
   */
  dragThreshold?: number | undefined;
  /**
   * Wrap navigation from the last slide to the first and back.
   * @default false
   */
  loop?: boolean | undefined;
  /**
   * Transition duration in milliseconds.
   * @default 500
   */
  duration?: number | undefined;
  /**
   * Index of the initially selected slide.
   * @default 0
   */
  startIndex?: number | undefined;
  /**
   * Enable pointer dragging.
   * @default true
   */
  watchDrag?: boolean | undefined;
  /**
   * Enable keyboard navigation.
   * @default true
   */
  watchFocus?: boolean | undefined;
  /**
   * @default "horizontal"
   */
  orientation?: "vertical" | "horizontal" | undefined;
  /**
   * Renders one slide from its item. Context: the item and its index.
   */
  itemSlot?: ((ctx: { item: T; index: number }) => import("@solidjs/web").JSX.Element) | undefined;
  /**
   * Custom content rendered inside the previous arrow instead of `prevIcon`.
   */
  prevSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Custom content rendered inside the next arrow instead of `nextIcon`.
   */
  nextSlot?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Slide content. Pass JSX for static slides, or a function that receives each item and its index.
   */
  children?: import("@solidjs/web").JSX.Element | undefined;
  /**
   * Called with the selected index whenever the selected slide changes.
   */
  onSelect?: ((selectedIndex: number) => void) | undefined;
}
// END GENERATED from spec/components/Carousel.json
