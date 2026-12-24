import type { Component } from "solid-js";
import {
  ComponentA11yBlock,
  ComponentAnatomyBlock,
  ComponentApiBlock,
  ComponentExamplesBlock,
  ComponentGuidanceBlock,
  ComponentHeaderBlock,
  IconBrowserBlock,
  TokenTableBlock,
} from "#components/blocks/ComponentBlocks";
import { LivePreviewBlock } from "#components/blocks/LivePreviewBlock";
import { RadarChartBlock } from "#components/blocks/RadarChartBlock";
import { ParagraphBlock } from "./ParagraphBlock";
import { SectionBlock } from "./SectionBlock";
import { CalloutBlock } from "./CalloutBlock";
import { ImageBlock } from "./ImageBlock";
import { CodeBlock } from "./CodeBlock";
import { TableBlock } from "./TableBlock";
import { TabsBlock } from "./TabsBlock";
import { TabItemBlock } from "./TabItemBlock";
import { StepsBlock } from "./StepsBlock";
import { StepItemBlock } from "./StepItemBlock";
import { CardsBlock } from "./CardsBlock";
import { CardBlock } from "./CardBlock";
import { FileTreeBlock } from "./FileTreeBlock";
import { UnorderedListBlock } from "./UnorderedListBlock";
import { ListItemBlock } from "./ListItemBlock";
import { OrderedListBlock } from "./OrderedListBlock";
import { DividerBlock } from "./DividerBlock";
import { QuoteBlock } from "./QuoteBlock";
import { EmbedBlock } from "./EmbedBlock";
import { ScriptBlock } from "./ScriptBlock";
import { SceneBlock } from "./SceneBlock";
import { DialogueBlock } from "./DialogueBlock";

/**
 * The renderer of every block type in Space's block registry (src/space/content/registry/blocks.json). The component
 * reference blocks store only a component name and options; they render from the design package's docs bundle.
 */
export const blockRenderers: Record<string, Component<any>> = {
  ParagraphBlock,
  SectionBlock,
  CalloutBlock,
  ImageBlock,
  CodeBlock,
  TableBlock,
  TabsBlock,
  TabItemBlock,
  StepsBlock,
  StepItemBlock,
  CardsBlock,
  CardBlock,
  FileTreeBlock,
  UnorderedListBlock,
  OrderedListBlock,
  ListItemBlock,
  DividerBlock,
  QuoteBlock,
  EmbedBlock,
  ScriptBlock,
  SceneBlock,
  DialogueBlock,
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
