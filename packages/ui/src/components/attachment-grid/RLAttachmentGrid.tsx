import { For, Show, type Component } from "solid-js";
import type { AttachmentGridProps } from "./attachment-grid.types";
import { RLAttachmentGridTheme } from "../../themes.generated";
import { RLButton } from "../button/RLButton";
import { RLIcon } from "../icon/RLIcon";
import { RLImage } from "../image/RLImage";

const OMIT_KEYS = ["items", "columns", "tileWidth", "onOpen", "onDownload", "onDelete"] as const;

export const RLAttachmentGrid: Component<AttachmentGridProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLAttachmentGridTheme.setup(props, {
    omit: OMIT_KEYS,
  });

  const columns = () => Math.max(1, props.columns ?? 3);
  const tileWidth = () => props.tileWidth ?? 160;

  return (
    <Tag
      class={classes().root}
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      style={{ "--rl-grid-columns": `repeat(${columns()}, minmax(0, ${tileWidth()}px))` }}
      {...rest}
    >
      <For each={props.items ?? []}>
        {(item, index) => (
          <div class={classes().tile} data-slot="tile" data-part="tile">
            <Show
              when={item.isImage && item.thumbnail}
              fallback={
                <div class={classes().thumb} data-slot="thumb" data-part="thumb">
                  <RLIcon name="file" />
                </div>
              }
            >
              <RLImage
                class={classes().thumb}
                src={item.thumbnail}
                alt={item.name}
                data-slot="thumb"
                data-part="thumb"
              />
            </Show>
            <span class={classes().name} data-slot="name" data-part="name">
              {item.name}
            </span>
            <span class={classes().meta} data-slot="meta" data-part="meta">
              {item.size}
            </span>
            <div class={classes().actions} data-slot="actions" data-part="actions">
              <Show
                when={item.isImage}
                fallback={
                  <RLButton
                    variant="ghost"
                    color="neutral"
                    size="xs"
                    icon="download"
                    ariaLabel={`Download ${item.name}`}
                    onClick={() => props.onDownload?.(index())}
                  />
                }
              >
                <RLButton
                  variant="ghost"
                  color="neutral"
                  size="xs"
                  icon="eye"
                  ariaLabel={`Open ${item.name}`}
                  onClick={() => props.onOpen?.(index())}
                />
              </Show>
              <Show when={item.changeable}>
                <RLButton
                  variant="ghost"
                  color="neutral"
                  size="xs"
                  icon="x"
                  ariaLabel={`Remove ${item.name}`}
                  onClick={() => props.onDelete?.(index())}
                />
              </Show>
            </div>
          </div>
        )}
      </For>
      {children()}
    </Tag>
  );
};
