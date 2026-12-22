import { describe, it, expect } from "vite-plus/test";

import { RLTable } from "../src/components/table/RLTable";
import { RLTableCell } from "../src/components/table/RLTableCell";
import { RLTableRow } from "../src/components/table/RLTableRow";
import { renderSolid } from "./utils/normalize";
import type { TableApi, TableColumn, TableVisibleRow } from "../src/components/table/table.types";

describe("RLTable Theme & Logic Suite", () => {
  describe("RLTable Rendering & Features", () => {
    const sampleData = [
      { id: "1", name: "Alice", role: "Admin", score: 95, details: { team: "Core" } },
      { id: "2", name: "Bob", role: "Developer", score: 82, details: { team: "UI" } },
      { id: "3", name: "Charlie", role: "Developer", score: 88, details: { team: "UI" } },
    ];

    const columns: TableColumn[] = [
      { id: "id", field: "id", header: "ID" },
      { id: "name", field: "name", header: "Name", sortable: true },
      { id: "role", field: "role", header: "Role" },
      { id: "score", field: "score", header: "Score", sortable: true },
      { id: "team", field: "details.team", header: "Team" },
    ];

    it("renders table data with auto-inferred and explicit columns", () => {
      const html = renderSolid(RLTable, { data: sampleData, columns });

      expect(html).toContain("Alice");
      expect(html).toContain("Bob");
      expect(html).toContain("Charlie");
      expect(html).toContain("Core");
      expect(html).toContain("UI");
      expect(html).toContain("Score");

      const inferred = renderSolid(RLTable, { data: sampleData });
      expect(inferred).toContain("Role");
    });

    it("filters rows by the search text and shows the empty state", () => {
      const filteredHtml = renderSolid(RLTable, {
        data: sampleData,
        columns,
        searchable: true,
        search: "Alice",
      });
      expect(filteredHtml).toContain("Alice");
      expect(filteredHtml).not.toContain("Bob");

      const emptyHtml = renderSolid(RLTable, {
        data: [],
        columns,
        empty: "Custom empty message",
      });
      expect(emptyHtml).toContain("Custom empty message");
    });

    it("sorts by the sorting keys, descending", () => {
      const html = renderSolid(RLTable, {
        data: sampleData,
        columns,
        sorting: [{ column: "name", descending: true }],
      });
      expect(html.indexOf("Charlie")).toBeLessThan(html.indexOf("Bob"));
      expect(html.indexOf("Bob")).toBeLessThan(html.indexOf("Alice"));
      expect(html).toContain('aria-sort="descending"');
    });

    it("supports multi-level grouping with nested depth", () => {
      const html = renderSolid(RLTable, {
        data: sampleData,
        columns,
        grouping: ["role", "name"],
      });

      expect(html).toContain("Admin");
      expect(html).toContain("Developer");
      expect(html).toContain('data-slot="tr-group"');
      expect(html).toContain('data-depth="0"');
      expect(html).toContain('data-depth="1"');
    });

    it("draws the rows from the rowsSlot, from its visible rows", () => {
      const html = renderSolid(RLTable, {
        data: sampleData,
        columns: [{ id: "name", field: "name", header: "Name" }],
        rowsSlot: ({ visibleRows }: { visibleRows: TableVisibleRow[] }) =>
          visibleRows
            .map((item) =>
              item.kind === "row" ? (item.row as { name: string }).name.toUpperCase() : "",
            )
            .join(" "),
      });

      expect(html).toContain("ALICE");
      expect(html).toContain("BOB");
      expect(html).not.toContain("Alice");
    });

    it("applies the column alignment", () => {
      const html = renderSolid(RLTable, {
        data: sampleData,
        columns: [{ id: "score", field: "score", header: "Score", align: "end" }],
      });
      expect(html).toContain("--rl-col-align:end");
    });

    it("renders caption text", () => {
      const withCaption = renderSolid(RLTable, {
        data: sampleData,
        columns,
        caption: "Team roster",
      });
      expect(withCaption).toContain("<caption");
      expect(withCaption).toContain("Team roster");
    });

    it("renders emptySlot when there are no rows", () => {
      const html = renderSolid(RLTable, {
        data: [],
        columns,
        emptySlot: "NOTHING TO SEE",
      });
      expect(html).toContain("NOTHING TO SEE");
    });

    it("renders loadingSlot while loading", () => {
      const html = renderSolid(RLTable, {
        data: sampleData,
        columns,
        loading: true,
        loadingSlot: "FETCHING ROWS",
      });
      expect(html).toContain("FETCHING ROWS");
      expect(html).not.toContain("Alice");
    });

    it("renders tree rows by depth, with the chevron", () => {
      const treeData = [
        { id: "p1", name: "Parent 1", role: "Lead", score: 100, expandable: true, expanded: true },
        { id: "c1", name: "Child 1", role: "Dev", score: 80, depth: 1 },
      ];

      const html = renderSolid(RLTable, {
        data: treeData,
        columns: [
          { id: "id", field: "id", header: "ID" },
          { id: "name", field: "name", header: "Name" },
        ],
      });

      expect(html).toContain("Parent 1");
      expect(html).toContain("Child 1");
      expect(html).toContain('data-depth="1"');
      expect(html).toContain('aria-expanded="true"');
    });

    it("lets the rowsSlot draw the expanded content, from each row's expanded state and depth", () => {
      const treeData = [
        { id: "p1", name: "Parent 1", role: "Lead", score: 100, expandable: true, expanded: true },
        { id: "c1", name: "Child 1", role: "Dev", score: 80, depth: 1 },
      ];

      const html = renderSolid(RLTable, {
        data: treeData,
        columns: [{ id: "name", field: "name", header: "Name" }],
        rowsSlot: ({ visibleRows }: { visibleRows: TableVisibleRow[] }) =>
          visibleRows
            .map((item) => {
              if (item.kind !== "row") return "";
              const row = item.row as { id: string; expanded?: boolean };
              return `ROW ${item.id} DEPTH ${item.depth}${row.expanded ? ` DETAILS ${row.id}` : ""}`;
            })
            .join(" | "),
      });

      expect(html).toContain("ROW p1 DEPTH 0 DETAILS p1");
      expect(html).toContain("ROW c1 DEPTH 1");
    });

    it("selects and expands rows from the imperative API, for custom rows", () => {
      let api: TableApi | null = null;
      const selected: string[] = [];
      const expanded: string[] = [];

      renderSolid(RLTable, {
        data: sampleData,
        columns,
        onApi: (a: TableApi) => {
          api = a;
        },
        onSelect: (id: string) => {
          selected.push(id);
        },
        onExpandToggled: (id: string) => {
          expanded.push(id);
        },
      });

      expect(api).not.toBeNull();
      api!.selectRow("2");
      api!.toggleExpand("1");
      expect(selected).toEqual(["2"]);
      expect(expanded).toEqual(["1"]);
    });

    it("supports CSV and JSON data export", () => {
      let api: TableApi | null = null;

      renderSolid(RLTable, {
        data: sampleData,
        columns,
        onApi: (a: TableApi) => {
          api = a;
        },
      });

      expect(api).not.toBeNull();

      // CSV Export
      const csv = api!.exportToCsv();
      expect(csv).toContain("ID,Name,Role,Score,Team");
      expect(csv).toContain("1,Alice,Admin,95,Core");
      expect(csv).toContain("2,Bob,Developer,82,UI");

      // JSON Export
      const json = api!.exportToJson();
      const parsed = JSON.parse(json);
      expect(parsed).toHaveLength(3);
      expect(parsed[0].name).toBe("Alice");
      expect(parsed[0].team).toBe("Core");
    });

    it("computes faceted unique value counts and min/max ranges", () => {
      let api: TableApi | null = null;

      renderSolid(RLTable, {
        data: sampleData,
        columns,
        onApi: (a: TableApi) => {
          api = a;
        },
      });

      expect(api).not.toBeNull();

      const roleMap = api!.getFacetedUniqueValues("role");
      expect(roleMap.get("Admin")).toBe(1);
      expect(roleMap.get("Developer")).toBe(2);

      const scoreRange = api!.getFacetedMinMaxValues("score");
      expect(scoreRange).toEqual([82, 95]);
    });

    it("renders drag handles for column and row reordering", () => {
      const htmlCols = renderSolid(RLTable, {
        data: sampleData,
        columns,
        columnReordering: true,
      });
      expect(htmlCols).toContain('data-slot="drag-handle"');

      const htmlRows = renderSolid(RLTable, {
        data: sampleData,
        columns,
        rowReordering: true,
      });
      expect(htmlRows).toContain('data-col-id="reorder"');
      expect(htmlRows).toContain('data-slot="drag-handle"');
    });

    it("renders the column resizer when columnResizing is set", () => {
      const html = renderSolid(RLTable, { data: sampleData, columns, columnResizing: true });
      expect(html).toContain('data-slot="resizer"');
    });

    it("renders a row menu button on every row when rowMenu is set", () => {
      const html = renderSolid(RLTable, {
        data: sampleData,
        columns: [{ id: "name", field: "name", header: "Name" }],
        rowMenu: true,
      });
      expect(html).toContain('data-col-id="actions"');
      expect(html).toContain('data-slot="trigger"');
    });
  });

  describe("RLTable restored features", () => {
    const people = [
      { id: "1", name: "Alice", team: "Red", score: 3 },
      { id: "2", name: "Bob", team: "Red", score: 5 },
      { id: "3", name: "Charlie", team: "Blue", score: 4 },
    ];
    const peopleColumns: TableColumn[] = [
      { id: "name", field: "name", header: "Name", sortable: true },
      { id: "team", field: "team", header: "Team", sortable: true },
      { id: "score", field: "score", header: "Score", aggregation: "sum" },
    ];

    it("sorts by several keys in priority order", () => {
      const html = renderSolid(RLTable, {
        data: people,
        columns: peopleColumns,
        sorting: [
          { column: "team", descending: false },
          { column: "name", descending: true },
        ],
      });
      // Blue (Charlie) first, then the Red rows by name descending: Bob before Alice.
      expect(html.indexOf("Charlie")).toBeLessThan(html.indexOf("Bob"));
      expect(html.indexOf("Bob")).toBeLessThan(html.indexOf("Alice"));
    });

    it("renders per-column cells in the rowsSlot, from its visible columns", () => {
      const html = renderSolid(RLTable, {
        data: people,
        columns: peopleColumns,
        rowsSlot: ({
          visibleRows,
          columns,
        }: {
          visibleRows: TableVisibleRow[];
          columns: TableColumn[];
        }) =>
          visibleRows
            .map((item) => {
              if (item.kind !== "row") return "";
              const row = item.row as Record<string, unknown>;
              return columns
                .map((column) => {
                  const value = String(row[column.field ?? column.id ?? ""]);
                  return column.id === "name" ? value.toUpperCase() : value;
                })
                .join("|");
            })
            .join(" "),
      });
      expect(html).toContain("ALICE");
      expect(html).toContain("Red");
      expect(html).not.toContain("RED");
    });

    it("renders the row actions menu from each row's actions", () => {
      const html = renderSolid(RLTable, {
        data: people.map((p) => ({ ...p, actions: [{ id: "edit", label: "Edit" }] })),
        columns: peopleColumns,
        rowMenu: true,
      });
      expect(html).toContain('data-col-id="actions"');
      expect(html).toContain('data-slot="trigger"');
    });

    it("shows a footer with the column aggregation", () => {
      const html = renderSolid(RLTable, { data: people, columns: peopleColumns });
      expect(html).toContain('data-slot="tfoot"');
      expect(html).toContain(">12<");
    });

    it("renders the caption slot in place of the caption text", () => {
      const html = renderSolid(RLTable, {
        data: people,
        columns: peopleColumns,
        caption: "Plain caption",
        captionSlot: () => "Custom caption",
      });
      expect(html).toContain("Custom caption");
      expect(html).not.toContain("Plain caption");
    });

    it("hides the columns listed in columnVisibility", () => {
      const html = renderSolid(RLTable, {
        data: people,
        columns: peopleColumns,
        columnVisibility: ["team"],
      });
      expect(html).not.toContain('data-col-id="team"');
      expect(html).toContain('data-col-id="name"');
    });

    it("applies the column min and max width", () => {
      const html = renderSolid(RLTable, {
        data: people,
        columns: [{ id: "name", field: "name", minWidth: 80, maxWidth: 200 }],
      });
      expect(html).toContain("--rl-col-min-width:80px");
      expect(html).toContain("--rl-col-max-width:200px");
    });

    it("renders the row class and the cell spans", () => {
      const html = renderSolid(RLTable, {
        data: [
          { ...people[0], class: "hot", spans: [{ columnId: "name", colspan: 2, rowspan: 1 }] },
        ],
        columns: peopleColumns,
      });
      expect(html).toContain("hot");
      expect(html).toContain('colspan="2"');
    });

    it("renders the body top and bottom slots around the rows", () => {
      const html = renderSolid(RLTable, {
        data: people,
        columns: peopleColumns,
        bodyTopSlot: () => "TOP ROW",
        bodyBottomSlot: () => "BOTTOM ROW",
      });
      expect(html.indexOf("TOP ROW")).toBeLessThan(html.indexOf("Alice"));
      expect(html.indexOf("Alice")).toBeLessThan(html.indexOf("BOTTOM ROW"));
    });
  });

  describe("TableRow and TableCell parts", () => {
    it("renders a row with a divider by default and none when divider is off", () => {
      const on = renderSolid(RLTableRow, { children: "A" });
      const off = renderSolid(RLTableRow, { divider: false, children: "B" });
      expect(on).toContain('data-part="TableRow"');
      expect(on).toContain("border-b-1");
      expect(off).not.toContain("border-b-1");
    });

    it("renders the text in a cell with the header look and keeps the children after it", () => {
      const header = renderSolid(RLTableCell, { text: "Name", header: true });
      const body = renderSolid(RLTableCell, { text: "Area", children: "CONTROL" });
      expect(header).toContain('data-part="TableCell"');
      expect(header).toContain("Name");
      expect(header).toContain("uppercase");
      expect(body).toContain("Area");
      expect(body).not.toContain("uppercase");
      expect(body.indexOf("Area")).toBeLessThan(body.indexOf("CONTROL"));
    });

    it("renders no text span when the cell has no text", () => {
      const html = renderSolid(RLTableCell, { children: "ONLY" });
      expect(html).not.toContain("truncate");
      expect(html).toContain("ONLY");
    });
  });
});
