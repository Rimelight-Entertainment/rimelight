import { describe, it, expect } from "vite-plus/test";

import { RLTable } from "../src/components/table/RLTable";
import { RLTableCell } from "../src/components/table/RLTableCell";
import { RLTableRow } from "../src/components/table/RLTableRow";
import { renderSolid } from "./utils/normalize";
import type { TableApi, WebTableColumn, WebTableRow } from "../src/components/table/table.types";

describe("RLTable Theme & Logic Suite", () => {
  describe("RLTable Rendering & Features", () => {
    const sampleData = [
      { id: "1", name: "Alice", role: "Admin", score: 95, details: { team: "Core" } },
      { id: "2", name: "Bob", role: "Developer", score: 82, details: { team: "UI" } },
      { id: "3", name: "Charlie", role: "Developer", score: 88, details: { team: "UI" } },
    ];

    const columns: WebTableColumn<(typeof sampleData)[0]>[] = [
      { accessorKey: "id", header: "ID" },
      { accessorKey: "name", header: "Name" },
      { accessorKey: "role", header: "Role" },
      { accessorKey: "score", header: "Score" },
      {
        id: "team",
        header: "Team",
        accessorFn: (row) => row.details.team,
      },
    ];

    it("renders table data with auto-inferred and explicit columns", () => {
      const html = renderSolid(RLTable, {
        data: sampleData,
        columns,
      });

      expect(html).toContain("Alice");
      expect(html).toContain("Bob");
      expect(html).toContain("Charlie");
      expect(html).toContain("Core");
      expect(html).toContain("UI");
      expect(html).toContain("Score");
    });

    it("supports search filtering and empty states", () => {
      const filteredHtml = renderSolid(RLTable, {
        data: sampleData,
        columns,
        globalFilter: "Alice",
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

    it("renders per-column cell overrides from WebTableColumn.cell", () => {
      const html = renderSolid(RLTable, {
        data: sampleData,
        columns: [
          {
            accessorKey: "name",
            header: "Name",
            cell: ({ row }: { row: WebTableRow<(typeof sampleData)[0]> }) =>
              row.original.name.toUpperCase(),
          },
        ],
      });

      expect(html).toContain("ALICE");
      expect(html).toContain("BOB");
      expect(html).not.toContain("Alice");
    });

    it("renders caption text and captionSlot over caption prop", () => {
      const withCaption = renderSolid(RLTable, {
        data: sampleData,
        columns,
        caption: "Team roster",
      });
      expect(withCaption).toContain("<caption");
      expect(withCaption).toContain("Team roster");

      const withSlot = renderSolid(RLTable, {
        data: sampleData,
        columns,
        caption: "Ignored",
        captionSlot: "Custom caption",
      });
      expect(withSlot).toContain("Custom caption");
      expect(withSlot).not.toContain("Ignored");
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

    it("supports tree/hierarchical sub-rows", () => {
      const treeData = [
        {
          id: "p1",
          name: "Parent 1",
          role: "Lead",
          score: 100,
          children: [{ id: "c1", name: "Child 1", role: "Dev", score: 80 }],
        },
      ];

      const html = renderSolid(RLTable, {
        data: treeData,
        columns: [
          { accessorKey: "id", header: "ID" },
          { accessorKey: "name", header: "Name" },
        ],
        expanded: { p1: true },
        getSubRows: (r: {
          children?: Array<{ id: string; name: string; role: string; score: number }>;
        }) => r.children,
      });

      expect(html).toContain("Parent 1");
      expect(html).toContain("Child 1");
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

      // Faceted Unique Values
      const roleMap = api!.getFacetedUniqueValues("role");
      expect(roleMap.get("Admin")).toBe(1);
      expect(roleMap.get("Developer")).toBe(2);

      // Faceted Min/Max
      const scoreRange = api!.getFacetedMinMaxValues("score");
      expect(scoreRange).toEqual([82, 95]);
    });

    it("renders dedicated drag handles for column and row reordering", () => {
      const htmlCols = renderSolid(RLTable, {
        data: sampleData,
        columns,
        enableColumnReordering: true,
      });
      expect(htmlCols).toContain('data-slot="drag-handle"');

      const htmlRows = renderSolid(RLTable, {
        data: sampleData,
        columns,
        enableRowReordering: true,
      });
      expect(htmlRows).toContain('data-col-id="reorder"');
      expect(htmlRows).toContain('data-slot="drag-handle"');
    });

    it("renders actions dropdown column cleanly from actions property", () => {
      const actionsCols: WebTableColumn<any>[] = [
        { accessorKey: "name", header: "Name" },
        {
          id: "actions",
          actions: (row) => [
            { label: "Edit", icon: "i-lucide-pencil", href: `/edit/${row.original.id}` },
            { kind: "separator" },
            { label: "Delete", icon: "i-lucide-trash-2", color: "error" },
          ],
        },
      ];
      const html = renderSolid(RLTable, {
        data: sampleData,
        columns: actionsCols,
      });
      expect(html).toContain('data-col-id="actions"');
      expect(html).toContain('data-slot="trigger"');
    });

    it("auto-injects actions column when actions prop is passed to table", () => {
      const html = renderSolid(RLTable, {
        data: sampleData,
        columns: [{ accessorKey: "name", header: "Name" }],
        actions: (row: WebTableRow<{ id: number }>) => [
          { label: "View Profile", href: `/profile/${row.original.id}` },
        ],
      });
      expect(html).toContain('data-col-id="actions"');
      expect(html).toContain('data-slot="trigger"');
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
