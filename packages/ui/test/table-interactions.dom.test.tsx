import { describe, it, expect, afterEach } from "vite-plus/test";
import { createSignal, flush } from "solid-js";
import { render } from "@solidjs/web";
import { RLTable } from "../src/components/table/RLTable";
import type {
  TableApi,
  TableCellRef,
  TableColumn,
  TableEditingCellState,
  TableSort,
} from "../src/components/table/table.types";

// Client render (events and reactive memos). renderToString in the node project has neither.
const disposers: Array<() => void> = [];

function mountComponent(fn: () => any): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  disposers.push(render(fn, container));
  return container;
}

afterEach(() => {
  while (disposers.length) disposers.pop()?.();
  document.body.innerHTML = "";
});

describe("RLTable — DOM & TableApi interactions", () => {
  const sampleData = [
    { id: "1", name: "Alice", role: "Admin", score: 95, details: { team: "Core" } },
    { id: "2", name: "Bob", role: "Developer", score: 82, details: { team: "UI" } },
    { id: "3", name: "Charlie", role: "Developer", score: 88, details: { team: "UI" } },
  ];

  const columns: TableColumn[] = [
    { id: "id", field: "id", header: "ID" },
    { id: "name", field: "name", header: "Name", sortable: true },
    { id: "role", field: "role", header: "Role" },
    { id: "score", field: "score", header: "Score" },
    { id: "team", field: "details.team", header: "Team" },
  ];

  it("exposes TableApi with the filtered rows and the visible columns", () => {
    let api: TableApi | null = null;

    mountComponent(() => (
      <RLTable
        data={sampleData}
        columns={columns}
        onApi={(a: TableApi) => {
          api = a;
        }}
      />
    ));

    expect(api).not.toBeNull();
    expect(api!.getFilteredRows().length).toBe(3);
    expect(api!.getColumns().length).toBe(5);
    expect(api!.getSelectedRows().length).toBe(0);

    api!.toggleAllRowsSelected(true);
    flush();
    expect(api!.getSelectedRows().map((r) => r.id)).toEqual(["1", "2", "3"]);
    expect(api!.getState().selected).toEqual(["1", "2", "3"]);
  });

  it("selects rows on click, extending with ctrl and reporting through onUpdateSelected", () => {
    const selections: string[][] = [];
    const picks: [string, boolean, boolean][] = [];

    mountComponent(() => (
      <RLTable
        data={sampleData}
        columns={columns}
        onUpdateSelected={(ids: string[]) => selections.push(ids)}
        onSelect={(id: string, shift: boolean, ctrl: boolean) => picks.push([id, shift, ctrl])}
      />
    ));

    const row = (id: string) => document.querySelector<HTMLElement>(`tr[data-row-id="${id}"]`)!;

    row("1").click();
    flush();
    expect(selections.at(-1)).toEqual(["1"]);

    row("3").dispatchEvent(new MouseEvent("click", { bubbles: true, ctrlKey: true }));
    flush();
    expect(selections.at(-1)).toEqual(["1", "3"]);
    expect(picks.at(-1)).toEqual(["3", false, true]);
  });

  it("sorts through setSorting and reports the change", () => {
    let api: TableApi | null = null;
    const sorts: TableSort[][] = [];

    mountComponent(() => (
      <RLTable
        data={sampleData}
        columns={columns}
        onUpdateSorting={(sorting: TableSort[]) => sorts.push(sorting)}
        onApi={(a: TableApi) => {
          api = a;
        }}
      />
    ));

    api!.setSorting([{ column: "name", descending: true }]);
    flush();
    expect(api!.getSortedRows().map((r) => r.id)).toEqual(["3", "2", "1"]);
    expect(sorts).toEqual([[{ column: "name", descending: true }]]);
  });

  it("propagates a tree row's selection to its descendants on click", () => {
    const treeData = [
      { id: "p1", name: "Parent 1", depth: 0, expandable: true, expanded: true },
      { id: "c1", name: "Child 1", depth: 1 },
      { id: "c2", name: "Child 2", depth: 1 },
      { id: "p2", name: "Parent 2", depth: 0 },
    ];
    const selections: string[][] = [];

    mountComponent(() => (
      <RLTable
        data={treeData}
        columns={[{ id: "name", field: "name" }]}
        onUpdateSelected={(ids: string[]) => selections.push(ids)}
      />
    ));

    const row = (id: string) => document.querySelector<HTMLElement>(`tr[data-row-id="${id}"]`)!;
    row("p1").click();
    flush();
    expect(selections.at(-1)).toEqual(["p1", "c1", "c2"]);
  });

  it("reports column sizing and ordering, and sets the cell editing state via TableApi", () => {
    let api: TableApi | null = null;
    const resized: [string, number][] = [];
    const orders: string[][] = [];
    const editing: TableEditingCellState[] = [];

    mountComponent(() => (
      <RLTable
        data={sampleData}
        columns={columns}
        editing
        onColumnResized={(column: string, width: number) => resized.push([column, width])}
        onUpdateColumnOrder={(order: string[]) => orders.push(order)}
        onUpdateEditingCell={(cell: TableCellRef) =>
          editing.push(cell.rowId ? { rowId: cell.rowId, columnId: cell.columnId ?? "" } : null)
        }
        onApi={(a: TableApi) => {
          api = a;
        }}
      />
    ));

    api!.setColumnSizing("name", 220);
    expect(resized).toEqual([["name", 220]]);

    api!.setColumnOrder(["team", "name"]);
    flush();
    expect(orders.at(-1)).toEqual(["team", "name"]);
    expect(api!.getVisibleColumns()[0]!.id).toBe("team");

    api!.setEditingCell({ rowId: "1", columnId: "name" });
    flush();
    expect(api!.getEditingCell()).toEqual({ rowId: "1", columnId: "name" });
    expect(editing.at(-1)).toEqual({ rowId: "1", columnId: "name" });
    api!.setEditingCell(null);
    flush();
    expect(api!.getEditingCell()).toBeNull();
  });

  it("hides and shows columns through setColumnVisibility", () => {
    let api: TableApi | null = null;
    // columnVisibility is controlled (spec: updateColumnVisibility), so the caller keeps it in sync.
    const [hidden, setHidden] = createSignal<string[]>([]);

    mountComponent(() => (
      <RLTable
        data={sampleData}
        columns={columns}
        columnVisibility={hidden()}
        onUpdateColumnVisibility={setHidden}
        onApi={(a: TableApi) => {
          api = a;
        }}
      />
    ));

    expect(api!.getVisibleColumns().length).toBe(5);
    api!.setColumnVisibility("team", false);
    flush();
    expect(api!.getVisibleColumns().length).toBe(4);
    expect(api!.getState().columnVisibility["team"]).toBe(false);

    api!.setColumnVisibility("team", true);
    flush();
    expect(api!.getVisibleColumns().length).toBe(5);
    expect(api!.getState().columnVisibility["team"]).toBeUndefined();
  });

  it("sets row and column pinning and the cell editing state via TableApi", () => {
    let api: TableApi | null = null;

    mountComponent(() => (
      <RLTable
        data={sampleData}
        columns={columns}
        editing
        onApi={(a: TableApi) => {
          api = a;
        }}
      />
    ));

    expect(api).not.toBeNull();

    api!.setRowPinning({ top: ["3"] });
    flush();
    // getState always reports both lists, even when the caller set only one.
    expect(api!.getState().rowPinning).toEqual({ top: ["3"], bottom: [] });

    api!.setColumnPinning({ left: ["name"] });
    flush();
    expect(api!.getState().columnPinning).toEqual({ left: ["name"], right: [] });

    api!.setEditingCell({ rowId: "1", columnId: "name" });
    flush();
    expect(api!.getEditingCell()).toEqual({ rowId: "1", columnId: "name" });
    api!.setEditingCell(null);
    flush();
    expect(api!.getEditingCell()).toBeNull();
  });
});
