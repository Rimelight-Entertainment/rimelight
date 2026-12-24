import { For, Show, type Component } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { InlineMark, InlineNode, LinkInlineNode, MentionInlineNode } from "../types/inline";
import { collectionColor, entryHref } from "../labels";
import { resolveRichText } from "../richtext";
import { RLIcon } from "@rimelight/ui/components/icon/RLIcon.tsx";

// ─── Nodes ───────────────────────────────────────────────────────────────────

const isExternal = (url: string) => /^(https?:)?\/\//i.test(url);

function withMarks(text: string, marks: InlineMark[] = []): JSX.Element {
  let node: JSX.Element = text;
  if (marks.includes("bold")) node = <strong>{node}</strong>;
  if (marks.includes("italic")) node = <em>{node}</em>;
  if (marks.includes("underline")) node = <u>{node}</u>;
  if (marks.includes("strikethrough")) node = <s>{node}</s>;
  if (marks.includes("code"))
    node = (
      <code class="not-prose rounded bg-elevated px-1.5 py-0.5 font-mono text-[0.875em]">
        {node}
      </code>
    );
  return node;
}

const LinkView: Component<{ node: LinkInlineNode }> = (props) => {
  const external = () => isExternal(props.node.url ?? "");
  const newTab = () => props.node.openInNewTab ?? external();
  return (
    <a
      href={props.node.url || "#"}
      target={newTab() ? "_blank" : undefined}
      rel={external() ? "noopener noreferrer" : undefined}
      class="content-link text-primary-500 underline decoration-primary-500/40 underline-offset-2 transition-colors hover:decoration-primary-500"
    >
      <For each={props.node.children ?? []}>{(c) => <>{withMarks(c.text, c.marks)}</>}</For>
      {external() && (
        // Same icon and size RLLink uses for external links.
        <RLIcon
          name="external-link"
          size="sm"
          class="ml-0.5 inline-block align-[-0.1em] opacity-70"
        />
      )}
    </a>
  );
};

/**
 * Entry mention: the entry's title as text in its page type's colour, so every Character reads in one colour and every
 * Location in another. The public API delivers mentions resolved: a colour, and an href only when the target is
 * published. A mention that was not delivered by it gets its page type's derived colour and default address.
 */
export const MentionView: Component<{ node: MentionInlineNode }> = (props) => {
  const color = () => props.node.color ?? collectionColor(props.node.collection);
  const href = () => (props.node.color ? props.node.href : entryHref(undefined, props.node));
  const label = () => props.node.title || props.node.slug;
  return (
    <Show
      when={href()}
      fallback={
        <span
          class="content-mention font-medium"
          style={{ color: color() }}
          title={props.node.collection === "game-content" ? undefined : props.node.collection}
        >
          {label()}
        </span>
      }
    >
      <a
        href={href()}
        data-collection={props.node.collection}
        title={props.node.collection === "game-content" ? undefined : props.node.collection}
        class="content-mention font-medium no-underline decoration-current/40 underline-offset-2 hover:underline"
        style={{ color: color() }}
      >
        {label()}
      </a>
    </Show>
  );
};

/**
 * One inline node. The node is read inside JSX (a tracking scope) by a plain switch, rather than
 * `Switch`/`Match` conditions, which Solid flags when they read store values.
 */
export const InlineNodeView: Component<{ node: InlineNode }> = (props) => (
  <>{renderInlineNode(props.node)}</>
);

function renderInlineNode(node: InlineNode): JSX.Element {
  switch (node.type) {
    case "text":
      return withMarks(node.text ?? "", node.marks);
    case "link":
      return <LinkView node={node} />;
    case "mention":
      return <MentionView node={node} />;
    case "emoji":
      return (
        <span role="img" aria-label={node.shortcode ?? undefined} class="content-emoji">
          {node.emoji}
        </span>
      );
    case "value":
      return <span class="content-value font-medium">{node.text ?? ""}</span>;
    case "icon":
      return (
        <span
          class={`${node.name} content-inline-icon inline-block size-[1.1em] align-[-0.175em]`}
          role={node.label ? "img" : undefined}
          aria-label={node.label}
          aria-hidden={node.label ? undefined : "true"}
        />
      );
    default:
      return null;
  }
}

export const InlineNodes: Component<{ nodes: InlineNode[] | undefined }> = (props) => (
  <For each={props.nodes ?? []}>{(node) => <InlineNodeView node={node} />}</For>
);

/** Renders any rich text value (nodes or a per-locale map) for `locale`. */
export const RichText: Component<{ value: unknown; locale?: string | undefined }> = (props) => (
  <InlineNodes nodes={resolveRichText(props.value, props.locale ?? "en")} />
);
