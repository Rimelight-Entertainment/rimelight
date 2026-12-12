import { For, Show, createMemo, createSignal } from "solid-js";
import {
  PALETTES,
  SIZES,
  SPECS,
  type ComponentNodeSpec,
  type NodeSpec,
  type PropValues,
  type SpecProp,
  type VariantSpec,
} from "./model.ts";

type ControlKind = "enum" | "bool" | "text" | "number" | "palette" | "size" | "json";

/** Spec prop types that have no control in the gallery (callbacks, the ui object, props types). */
const UNEDITABLE = new Set(["ui", "Event", "tag"]);

function controlKind(prop: SpecProp): ControlKind {
  const type = prop.type;
  if (typeof type === "string") {
    switch (type) {
      case "bool":
        return "bool";
      case "string":
      case "icon":
      case "class":
        return "text";
      case "int":
      case "float":
      case "length":
        return "number";
      case "palette":
        return "palette";
      case "size":
        return "size";
      default:
        return "json";
    }
  }
  return "enum" in type ? "enum" : "json";
}

function isEditable(prop: SpecProp): boolean {
  if (prop.platforms && !prop.platforms.includes("web")) return false;
  const type = prop.type;
  if (typeof type === "string") return !UNEDITABLE.has(type);
  return !("props" in type) && !("fn" in type);
}

/** The first component node of a variant, depth first: the same node as `findRootPath`. */
function rootNode(nodes: NodeSpec[]): ComponentNodeSpec | undefined {
  for (const node of nodes) {
    if (node.kind === "component") return node;
    const inner = rootNode(node.children);
    if (inner) return inner;
  }
  return undefined;
}

export interface PropsPanelProps {
  component: () => string | undefined;
  variant: () => VariantSpec;
  overrides: () => PropValues;
  onOverride: (name: string, value: unknown) => void;
  onReset: (name: string) => void;
  onResetAll: () => void;
}

/**
 * Controls for the spec's props, applied live to the variant's root component. The
 * story's own props are the starting values; a control writes an override that the
 * stage merges over them until it is reset.
 */
export function PropsPanel(props: PropsPanelProps) {
  const spec = () => {
    const name = props.component();
    return name ? SPECS.get(name) : undefined;
  };
  const rows = createMemo(() => (spec()?.props ?? []).filter(isEditable));
  const base = () => rootNode(props.variant().tree)?.props ?? {};

  const valueOf = (prop: SpecProp): unknown => {
    const overrides = props.overrides();
    if (prop.name in overrides) return overrides[prop.name];
    if (prop.name in base()) return base()[prop.name];
    return prop.default;
  };

  return (
    <aside class="gallery-props" aria-label="Props">
      <header class="gallery-props-head">
        <h2>Props</h2>
        <Show when={Object.keys(props.overrides()).length > 0}>
          <button type="button" class="gallery-button" onClick={() => props.onResetAll()}>
            Reset all
          </button>
        </Show>
      </header>
      <Show when={spec()} fallback={<p class="gallery-muted">This page has no component spec.</p>}>
        <For each={rows()}>
          {(prop) => (
            <PropRow
              prop={prop}
              value={() => valueOf(prop)}
              overridden={() => prop.name in props.overrides()}
              onChange={(value) => props.onOverride(prop.name, value)}
              onReset={() => props.onReset(prop.name)}
            />
          )}
        </For>
      </Show>
    </aside>
  );
}

interface PropRowProps {
  prop: SpecProp;
  value: () => unknown;
  overridden: () => boolean;
  onChange: (value: unknown) => void;
  onReset: () => void;
}

function PropRow(props: PropRowProps) {
  return (
    <div class="gallery-prop">
      <div class="gallery-prop-head">
        <label class="gallery-prop-name" title={props.prop.description ?? ""}>
          {props.prop.name}
        </label>
        <Show when={props.overridden()}>
          <button type="button" class="gallery-link" onClick={() => props.onReset()}>
            reset
          </button>
        </Show>
      </div>
      <PropControl
        prop={props.prop}
        value={props.value}
        overridden={props.overridden}
        onChange={props.onChange}
      />
    </div>
  );
}

type PropControlProps = Pick<PropRowProps, "prop" | "value" | "overridden" | "onChange">;

/** A value as the text of a text input or select. Objects are JSON, never "[object Object]". */
function displayText(value: unknown): string {
  if (value === undefined || value === null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint")
    return String(value);
  return JSON.stringify(value);
}

function PropControl(props: PropControlProps) {
  const kind = () => controlKind(props.prop);
  const options = (): string[] => {
    const type = props.prop.type;
    if (typeof type !== "string" && "enum" in type) return (type as { enum: string[] }).enum;
    if (controlKind(props.prop) === "palette") return [...PALETTES];
    if (controlKind(props.prop) === "size") return [...SIZES];
    return [];
  };

  return (
    <Show
      when={kind() === "bool"}
      fallback={<OtherControl {...props} kind={kind()} options={options()} />}
    >
      <input
        type="checkbox"
        checked={Boolean(props.value())}
        onChange={(event: Event) =>
          props.onChange((event.currentTarget as HTMLInputElement).checked)
        }
      />
    </Show>
  );
}

function OtherControl(props: PropControlProps & { kind: ControlKind; options: string[] }) {
  return (
    <Show when={props.kind !== "json"} fallback={<JsonControl {...props} />}>
      <Show
        when={props.kind === "text" || props.kind === "number"}
        fallback={
          <select
            class="gallery-select"
            value={displayText(props.value())}
            onChange={(event: Event) =>
              props.onChange((event.currentTarget as HTMLSelectElement).value)
            }
          >
            <For each={props.options}>{(option) => <option value={option}>{option}</option>}</For>
          </select>
        }
      >
        <input
          class="gallery-input"
          type={props.kind === "number" ? "number" : "text"}
          value={displayText(props.value())}
          onInput={(event: Event) => {
            const raw = (event.currentTarget as HTMLInputElement).value;
            if (props.kind === "text") props.onChange(raw);
            else if (raw !== "" && Number.isFinite(Number(raw))) props.onChange(Number(raw));
          }}
        />
      </Show>
    </Show>
  );
}

/** Lists, models and unions: edited as JSON. Invalid JSON is shown and not applied. */
function JsonControl(props: PropControlProps) {
  const [text, setText] = createSignal(() => JSON.stringify(props.value(), null, 2));
  const [error, setError] = createSignal<string | undefined>(undefined);
  const shown = () =>
    props.overridden() || error() ? text() : JSON.stringify(props.value(), null, 2);

  return (
    <div class="gallery-json">
      <textarea
        class="gallery-textarea"
        rows={4}
        spellcheck={false}
        value={shown()}
        onInput={(event: Event) => {
          const raw = (event.currentTarget as HTMLTextAreaElement).value;
          setText(raw);
          try {
            const parsed: unknown = JSON.parse(raw);
            setError(undefined);
            props.onChange(parsed);
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Invalid JSON");
          }
        }}
      />
      <Show when={error()}>{(message) => <p class="gallery-error">{message()}</p>}</Show>
    </div>
  );
}
