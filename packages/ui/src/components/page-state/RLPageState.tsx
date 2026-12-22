import { Show, type Component } from "solid-js";
import type { PageStateProps } from "./page-state.types";
import { RLPageStateTheme } from "../../themes.generated";
import { RLSpinner } from "../spinner/RLSpinner";
import { RLEmpty } from "../empty/RLEmpty";
import { RLButton } from "../button/RLButton";

const OMIT_KEYS = [
  "state",
  "icon",
  "loadingText",
  "emptyTitle",
  "emptyDescription",
  "errorTitle",
  "errorDescription",
  "errorDetails",
  "retryLabel",
  "onRetry",
] as const;

export const RLPageState: Component<PageStateProps> = (props) => {
  const { Tag, classes, rest, children, theme } = RLPageStateTheme.setup(props, {
    omit: OMIT_KEYS,
  });

  const state = () => props.state ?? "loading";

  return (
    <Tag
      class={classes().root}
      data-slot="root"
      data-part="root"
      data-theme={theme()}
      data-state={state()}
      {...rest}
    >
      <Show when={state() === "loading"}>
        <RLSpinner />
        <span data-slot="loading" data-part="loading">
          {props.loadingText ?? "Loading..."}
        </span>
      </Show>
      <Show when={state() === "empty"}>
        <RLEmpty
          icon={props.icon ?? ""}
          title={props.emptyTitle ?? ""}
          description={props.emptyDescription ?? ""}
        />
      </Show>
      <Show when={state() === "error"}>
        <RLEmpty
          icon="circle-alert"
          title={props.errorTitle ?? "Could not load"}
          description={props.errorDescription ?? ""}
        />
        <Show when={props.errorDetails}>
          <pre class={classes().details} data-slot="details" data-part="details">
            {props.errorDetails}
          </pre>
        </Show>
        <RLButton
          variant="solid"
          color="primary"
          size="sm"
          label={props.retryLabel ?? "Try again"}
          onClick={() => props.onRetry?.()}
        />
      </Show>
      <Show when={state() === "loaded"}>{children()}</Show>
    </Tag>
  );
};
