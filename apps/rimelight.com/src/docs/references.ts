import type { BaseBlock } from "@rimelight/cms/blocks";
import { componentPartNames, findComponent, type DocsBundle } from "#docs/bundle";

/**
 * The component reference blocks and the default page built from them. Pure data (no rendering), so
 * the docs build check can run under node.
 */

export const COMPONENT_REFERENCE_TYPES = [
  "ComponentHeader",
  "ComponentApi",
  "ComponentExamples",
  "ComponentAnatomy",
  "ComponentA11y",
  "ComponentGuidance",
  "TokenTable",
  "IconBrowser",
] as const;

/** A block as stored in the CMS: the reference blocks need only `type` and `props`. */
export interface ReferenceCheckBlock {
  type: string;
  props?: Record<string, unknown>;
  children?: ReferenceCheckBlock[];
}

/** The blocks of the default page every bundle component gets, with no CMS entry. */
export function defaultComponentBlocks(component: string): BaseBlock[] {
  const blocks: Array<{ type: string; props: Record<string, unknown> }> = [
    { type: "ComponentHeader", props: { component } },
    { type: "ComponentExamples", props: { component, stories: [] } },
    { type: "ComponentApi", props: { component, sections: [], hide: [], show: [] } },
    { type: "ComponentApi", props: { component, sections: ["theme"], hide: [], show: [] } },
    { type: "ComponentApi", props: { component, sections: ["changelog"], hide: [], show: [] } },
    { type: "ComponentAnatomy", props: { component, parts: [] } },
    { type: "ComponentA11y", props: { component } },
    { type: "ComponentGuidance", props: { component } },
  ];
  return blocks.map((b, i) => ({ id: `default-${component}-${i}-${b.type}`, ...b })) as BaseBlock[];
}

const names = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];

/**
 * Every reference that names a component, a story or a part the bundle lacks. An empty list means
 * the blocks all resolve. `TokenTable` and `IconBrowser` filter by value, so they have nothing to check.
 */
export function docReferenceErrors(blocks: ReferenceCheckBlock[], bundle: DocsBundle): string[] {
  const errors: string[] = [];
  const visit = (list: ReferenceCheckBlock[]): void => {
    for (const block of list) {
      if (block.type !== "TokenTable" && block.type !== "IconBrowser") {
        if (COMPONENT_REFERENCE_TYPES.includes(block.type as never))
          checkComponentBlock(block, bundle, errors);
      }
      visit(block.children ?? []);
    }
  };
  visit(blocks);
  return errors;
}

function checkComponentBlock(
  block: ReferenceCheckBlock,
  bundle: DocsBundle,
  errors: string[],
): void {
  const props = block.props ?? {};
  const name = typeof props["component"] === "string" ? props["component"] : "";
  const component = findComponent(bundle, name);
  if (!component) {
    errors.push(`${block.type}: unknown component "${name}"`);
    return;
  }
  if (block.type === "ComponentExamples") {
    const stories = new Set(component.stories.map((s) => s.id));
    for (const id of names(props["stories"])) {
      if (!stories.has(id)) errors.push(`${block.type}: ${name} has no story "${id}"`);
    }
  }
  if (block.type === "ComponentAnatomy") {
    const parts = new Set(componentPartNames(component));
    for (const part of names(props["parts"])) {
      if (!parts.has(part)) errors.push(`${block.type}: ${name} has no part "${part}"`);
    }
  }
  if (block.type === "ComponentApi") {
    const propNames = new Set(component.props.map((p) => p.name));
    for (const prop of [...names(props["show"]), ...names(props["hide"])]) {
      if (!propNames.has(prop)) errors.push(`${block.type}: ${name} has no prop "${prop}"`);
    }
  }
}
