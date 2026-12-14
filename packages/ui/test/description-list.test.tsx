import { describe, it, expect } from "vite-plus/test";

import { RLDescriptionList } from "../src/components/description-list/RLDescriptionList";
import { RLDescriptionItem } from "../src/components/description-list/RLDescriptionItem";
import { renderToString } from "@solidjs/web";
import { renderSolid, cleanHtml } from "./utils/normalize";

describe("RLDescriptionList", () => {
  it("renders a dl root with the items as children", () => {
    const html = cleanHtml(
      renderToString(() => (
        <RLDescriptionList>
          <RLDescriptionItem term="Owner">Ana Ruiz</RLDescriptionItem>
          <RLDescriptionItem term="Status">Open</RLDescriptionItem>
        </RLDescriptionList>
      )),
    );
    expect(html.startsWith("<dl")).toBe(true);
    expect(html.match(/<div[^>]*data-slot="item"/g)?.length).toBe(2);
  });

  it("forwards aria-label to the dl", () => {
    const html = renderSolid(RLDescriptionList, { "aria-label": "Details" }, <div />);
    expect(html).toContain('aria-label="Details"');
  });
});

describe("RLDescriptionItem", () => {
  it("renders the term as dt and the children as dd", () => {
    const html = renderSolid(RLDescriptionItem, { term: "Due" }, <span>14 Nov 2026</span>);
    expect(html).toContain("<dt");
    expect(html).toContain("Due</dt>");
    expect(html).toContain("<dd");
    expect(html).toContain("<span>14 Nov 2026</span>");
  });

  it("accepts any content as the value", () => {
    const html = renderSolid(
      RLDescriptionItem,
      { term: "Areas" },
      <button type="button">Log time</button>,
    );
    expect(html).toContain("<button");
    expect(html).toContain("Log time</button>");
  });

  it("adds class to the item root", () => {
    const html = renderSolid(RLDescriptionItem, { term: "Tag", class: "extra-item" }, "x");
    expect(html).toContain("extra-item");
  });
});
