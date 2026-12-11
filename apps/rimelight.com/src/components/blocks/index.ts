import { LivePreviewBlock } from "./LivePreviewBlock";
import { RadarChartBlock } from "./RadarChartBlock";
import {
  ComponentA11yBlock,
  ComponentAnatomyBlock,
  ComponentApiBlock,
  ComponentExamplesBlock,
  ComponentGuidanceBlock,
  ComponentHeaderBlock,
  IconBrowserBlock,
  TokenTableBlock,
} from "./ComponentBlocks";

/**
 * Site renderers for built-in block types whose renderer needs site-only code. Passed to
 * `defineCmsConfig({ renderers })` and to the docs renderer. Screenplay blocks are package built-ins.
 * The component reference blocks store only a component name and options; they render from the
 * design package's docs bundle (packages/design generated/docs.json).
 */
export const siteBlockRenderers: Record<string, any> = {
  LivePreviewBlock,
  RadarChart: RadarChartBlock,
  ComponentHeader: ComponentHeaderBlock,
  ComponentApi: ComponentApiBlock,
  ComponentExamples: ComponentExamplesBlock,
  ComponentAnatomy: ComponentAnatomyBlock,
  ComponentA11y: ComponentA11yBlock,
  ComponentGuidance: ComponentGuidanceBlock,
  TokenTable: TokenTableBlock,
  IconBrowser: IconBrowserBlock,
};

export {
  ComponentA11yBlock,
  ComponentAnatomyBlock,
  ComponentApiBlock,
  ComponentExamplesBlock,
  ComponentGuidanceBlock,
  ComponentHeaderBlock,
  IconBrowserBlock,
  LivePreviewBlock,
  RadarChartBlock,
  TokenTableBlock,
};
