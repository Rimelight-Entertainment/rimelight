import { For, Show, type Component } from "solid-js";
import type { FilterBarProps } from "./filter-bar.types";
import { RLFilterBarTheme } from "../../themes.generated";
import { RLInput } from "../input/RLInput";
import { RLChip } from "../chip/RLChip";
import { RLButton } from "../button/RLButton";

const OMIT_KEYS = [
  "chips",
  "query",
  "searchLabel",
  "placeholder",
  "clearAllLabel",
  "onQueryChanged",
  "onChipRemoved",
  "onCleared",
] as const;

export const RLFilterBar: Component<FilterBarProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLFilterBarTheme.setup(props, {
    omit: OMIT_KEYS,
  });

  return (
    <Tag class={classes().root} data-slot="root" data-part="root" data-theme={theme()} {...rest}>
      <div class={classes().search} data-slot="search" data-part="search">
        <RLInput
          type="search"
          value={props.query ?? ""}
          placeholder={props.placeholder ?? "Search"}
          aria-label={props.searchLabel ?? "Search"}
          leadingIcon="search"
          onInput={(e) => props.onQueryChanged?.(e.currentTarget.value)}
        />
      </div>
      <div class={classes().chips} data-slot="chips" data-part="chips">
        <For each={props.chips ?? []}>
          {(chip) => (
            <RLChip
              label={chip.label}
              removable
              removeLabel={`Remove ${chip.label}`}
              onRemove={() => props.onChipRemoved?.(chip.key ?? "")}
            />
          )}
        </For>
      </div>
      <Show when={(props.chips ?? []).length > 0}>
        <RLButton
          class={classes().clear}
          variant="link"
          color="neutral"
          size="sm"
          label={props.clearAllLabel ?? "Clear all"}
          data-slot="clear"
          data-part="clear"
          onClick={() => props.onCleared?.()}
        />
      </Show>
      {children()}
    </Tag>
  );
};
