import { afterEach, describe, expect, it } from "vite-plus/test";
import { render } from "@solidjs/web";
import { BlockRenderer } from "#content/BlockRenderer";
import { isSafeHttpUrl, toEmbedUrl } from "#content/embed";
import { DividerBlock } from "#content/renderers/DividerBlock";
import { EmbedBlock } from "#content/renderers/EmbedBlock";
import { QuoteBlock } from "#content/renderers/QuoteBlock";
import type { BaseBlock } from "#content/types/blocks";

let dispose: (() => void) | undefined;
let host: HTMLElement | undefined;

function mount(view: () => any): HTMLElement {
  host = document.createElement("div");
  document.body.appendChild(host);
  dispose = render(view, host);
  return host;
}

afterEach(() => {
  dispose?.();
  host?.remove();
});

const block = (type: string, props: Record<string, any>): BaseBlock => ({
  id: `${type}-1`,
  type,
  props,
});

describe("DividerBlock", () => {
  it("renders a horizontal rule and nothing else", () => {
    const el = mount(() => <DividerBlock block={block("DividerBlock", {})} />);
    expect(el.querySelector("hr")).not.toBeNull();
    expect(el.textContent).toBe("");
  });
});

describe("QuoteBlock", () => {
  it("renders the quote text inside a blockquote, with its attribution", () => {
    const el = mount(() => (
      <QuoteBlock
        block={block("QuoteBlock", {
          text: [{ type: "text", text: "Ships are just boxes." }],
          attribution: "Ada",
        })}
      />
    ));
    const quote = el.querySelector("blockquote");
    expect(quote?.textContent).toContain("Ships are just boxes.");
    expect(el.querySelector("cite")?.textContent).toContain("Ada");
  });

  it("omits the citation when there is no attribution", () => {
    const el = mount(() => (
      <QuoteBlock block={block("QuoteBlock", { text: [{ type: "text", text: "Anon." }] })} />
    ));
    expect(el.querySelector("blockquote")?.textContent).toContain("Anon.");
    expect(el.querySelector("cite")).toBeNull();
  });
});

describe("EmbedBlock", () => {
  it("embeds a YouTube video in a privacy-enhanced iframe with its caption", () => {
    const el = mount(() => (
      <EmbedBlock
        block={block("EmbedBlock", {
          url: "https://www.youtube.com/watch?v=abc123",
          caption: "Trailer",
        })}
      />
    ));
    const frame = el.querySelector("iframe");
    expect(frame?.getAttribute("src")).toBe("https://www.youtube-nocookie.com/embed/abc123");
    expect(frame?.getAttribute("title")).toBe("Trailer");
    expect(el.querySelector("a")).toBeNull();
    expect(el.querySelector("figcaption")?.textContent).toBe("Trailer");
  });

  it("falls back to a plain, safely-attributed link for other https pages", () => {
    const el = mount(() => (
      <EmbedBlock block={block("EmbedBlock", { url: "https://example.com/clip" })} />
    ));
    expect(el.querySelector("iframe")).toBeNull();
    const link = el.querySelector("a");
    expect(link?.getAttribute("href")).toBe("https://example.com/clip");
    expect(link?.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("renders nothing clickable for javascript: urls", () => {
    const el = mount(() => (
      <EmbedBlock block={block("EmbedBlock", { url: "javascript:alert(1)" })} />
    ));
    expect(el.querySelector("iframe")).toBeNull();
    expect(el.querySelector("a")).toBeNull();
  });
});

describe("BlockRenderer", () => {
  const text = (value: string) => [{ type: "text", text: value }];
  const section = (title: string, children: BaseBlock[] = []): BaseBlock => ({
    ...block("SectionBlock", { title: text(title) }),
    id: title,
    children,
  });

  it("renders a block by its type", () => {
    const el = mount(() => <BlockRenderer block={block("DividerBlock", {})} locale="en" />);
    expect(el.querySelector("hr")).not.toBeNull();
  });

  it("takes heading levels from how deep sections are nested", () => {
    const el = mount(() => <BlockRenderer block={section("One", [section("Two")])} />);
    expect(el.querySelector("h2")?.textContent).toContain("One");
    expect(el.querySelector("h3")?.textContent).toContain("Two");
  });

  it("renders list items with the lists nested in them", () => {
    const item = (value: string, children: BaseBlock[] = []): BaseBlock => ({
      ...block("ListItemBlock", { content: text(value) }),
      id: value,
      children,
    });
    const inner = { ...block("OrderedListBlock", {}), children: [item("Inner")] };
    const list = { ...block("UnorderedListBlock", {}), children: [item("Outer", [inner])] };
    const el = mount(() => <BlockRenderer block={list} />);
    expect(el.querySelector("ul > li")?.textContent).toBe("OuterInner");
    expect(el.querySelector("ul > li > ol > li")?.textContent).toBe("Inner");
  });

  it("shows only the children of a type it does not know", () => {
    const unknown = { ...block("TimelineBlock", {}), children: [block("DividerBlock", {})] };
    const el = mount(() => <BlockRenderer block={unknown} />);
    expect(el.querySelector("hr")).not.toBeNull();
  });
});

describe("embed urls", () => {
  it("turns YouTube and Vimeo page links into embeddable iframes", () => {
    expect(toEmbedUrl("https://www.youtube.com/watch?v=abc_DEF-123")).toBe(
      "https://www.youtube-nocookie.com/embed/abc_DEF-123",
    );
    expect(toEmbedUrl("https://youtu.be/abc123")).toBe(
      "https://www.youtube-nocookie.com/embed/abc123",
    );
    expect(toEmbedUrl("https://m.youtube.com/embed/abc123")).toBe(
      "https://www.youtube-nocookie.com/embed/abc123",
    );
    expect(toEmbedUrl("https://vimeo.com/76979871")).toBe(
      "https://player.vimeo.com/video/76979871",
    );
  });

  it("refuses anything it cannot vouch for", () => {
    expect(toEmbedUrl("https://www.youtube.com/watch")).toBeNull();
    expect(toEmbedUrl("https://www.youtube.com/watch?v=a%22onload")).toBeNull();
    expect(toEmbedUrl("https://vimeo.com/channels/staffpicks")).toBeNull();
    expect(toEmbedUrl("http://youtu.be/abc123")).toBeNull();
    expect(toEmbedUrl("https://example.com/video")).toBeNull();
    expect(toEmbedUrl("not a url")).toBeNull();
  });

  it("only links https urls, never javascript: or data:", () => {
    expect(isSafeHttpUrl("https://example.com")).toBe(true);
    expect(isSafeHttpUrl("http://example.com")).toBe(false);
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeHttpUrl("")).toBe(false);
  });
});
