import { For, Show, type Component } from "solid-js";
import type { RLColorPickerProps } from "./color-picker.types";
import { RLColorPickerTheme } from "../../themes.generated";
import { createControllable } from "../../controllable";
import { DEFAULT_COLOR_AREA_HEX } from "../../constants/color";
import { uiT } from "../../locale";
import { RLColorArea } from "../color-area/RLColorArea";
import { RLInput } from "../input/RLInput";
import { RLColorSlider } from "../color-slider/RLColorSlider";
import { RLButton } from "../button/RLButton";

const OMIT_KEYS = ["value", "onUpdateValue", "disabled", "aria-label", "presets"] as const;

export const RLColorPicker: Component<RLColorPickerProps> = (props) => {
  const [color, setColor] = createControllable<string>(
    () => props.value,
    DEFAULT_COLOR_AREA_HEX,
    (next) => props.onUpdateValue?.(next),
  );
  const { Tag, classes, rest, theme } = RLColorPickerTheme.setup(props, { omit: OMIT_KEYS });

  return (
    <Tag
      data-slot="root"
      data-theme={theme()}
      role="group"
      aria-label={props["aria-label"] ?? uiT("color-picker.label")}
      data-disabled={props.disabled ? "" : undefined}
      class={classes().root}
      {...rest}
    >
      <RLColorArea
        class={classes().area}
        value={color()}
        onUpdateValue={setColor}
        disabled={props.disabled}
      />
      <RLColorSlider
        class={classes().hue}
        channel="hue"
        value={color()}
        onUpdateValue={setColor}
        disabled={props.disabled}
      />
      <RLInput
        class={classes().field}
        value={color()}
        onInput={(e) => {
          const hex = e.currentTarget.value.trim();
          if (/^#[0-9A-F]{6}$/i.test(hex)) setColor(hex);
        }}
        aria-label={uiT("color-picker.hex")}
        disabled={props.disabled === true}
      />
      <Show when={(props.presets ?? []).length > 0}>
        <div data-slot="presets" role="group" class={classes().presets}>
          <For each={props.presets}>
            {(hex) => (
              <RLButton
                type="button"
                variant="unstyled"
                class={classes().swatch}
                data-slot="swatch"
                data-selected={color().toLowerCase() === hex.toLowerCase() ? "" : undefined}
                aria-label={hex}
                aria-pressed={color().toLowerCase() === hex.toLowerCase() ? "true" : "false"}
                disabled={props.disabled}
                onClick={() => setColor(hex)}
                style={{ "--rl-swatch": hex }}
              />
            )}
          </For>
        </div>
      </Show>
    </Tag>
  );
};
