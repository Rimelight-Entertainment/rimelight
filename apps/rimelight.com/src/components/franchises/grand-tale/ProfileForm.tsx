import { type Component, createSignal, Show } from "solid-js";
import { t } from "@rimelight/i18n";
import { RLButton } from "@rimelight/ui/components/button/RLButton.tsx";
import { RLInput } from "@rimelight/ui/components/input/RLInput.tsx";
import { RLTextarea } from "@rimelight/ui/components/textarea/RLTextarea.tsx";
import { type Me, saveProfile } from "#content/builds";
import { ABOUT_MAX, isPlayerName } from "#space/player-builds-logic";
import { Field, Problem } from "./play";

/** How other players see this one. */
export const ProfileForm: Component<{ me: Me; onSaved: (me: Me) => void }> = (props) => {
  const [name, setName] = createSignal<string | null>(null);
  const [about, setAbout] = createSignal<string | null>(null);
  const [saved, setSaved] = createSignal(false);
  const [wrong, setWrong] = createSignal(false);
  const [problem, setProblem] = createSignal<string | null>(null);
  const save = async (): Promise<void> => {
    const [asName, asAbout] = [(name() ?? props.me.name ?? "").trim(), about() ?? props.me.about];
    setSaved(false);
    setWrong(!isPlayerName(asName));
    if (!isPlayerName(asName)) return;
    const answer = await saveProfile(asName, asAbout);
    setProblem("problem" in answer ? answer.problem : null);
    if ("problem" in answer) return;
    setSaved(true);
    props.onSaved(answer.value);
  };
  return (
    <form
      class="flex max-w-xl flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <Field label={t("page.play.account.name")} about={t("page.play.account.name-about")}>
        <RLInput
          value={name() ?? props.me.name ?? ""}
          onInput={(event) => setName(event.currentTarget.value)}
          invalid={wrong()}
          autocomplete="off"
        />
      </Field>
      <Field label={t("page.play.account.about")}>
        <RLTextarea
          rows={3}
          value={about() ?? props.me.about}
          onUpdateValue={(text) => setAbout(text.slice(0, ABOUT_MAX))}
        />
      </Field>
      <Show when={wrong()}>
        <p class="text-sm text-error-500" role="alert">
          {t("page.play.problem.name-wrong")}
        </p>
      </Show>
      <Problem code={problem()} />
      <div class="flex items-center gap-3">
        <RLButton type="submit" label={t("page.play.account.save")} />
        <Show when={saved()}>
          <span class="text-sm text-muted" role="status">
            {t("page.play.account.saved")}
          </span>
        </Show>
      </div>
    </form>
  );
};
