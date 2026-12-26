import { type Component, createSignal, Show } from "solid-js";
import { t } from "@rimelight/i18n";
import { RLButton } from "@rimelight/ui/components/button/RLButton.tsx";
import { RLModal } from "@rimelight/ui/components/modal/RLModal.tsx";
import { RLTextarea } from "@rimelight/ui/components/textarea/RLTextarea.tsx";
import { reportBuild } from "#content/builds";
import { Field, Pick, Problem } from "./play";

/** Tells staff what is wrong with a deck or a guide. */
export const ReportDialog: Component<{
  address: string;
  open: boolean;
  onOpen: (open: boolean) => void;
}> = (props) => {
  const [kind, setKind] = createSignal("offensive");
  const [text, setText] = createSignal("");
  const [sent, setSent] = createSignal(false);
  const [problem, setProblem] = createSignal<string | null>(null);
  const kinds = () => [
    { value: "offensive", label: t("page.play.report-kind.offensive") },
    { value: "spam", label: t("page.play.report-kind.spam") },
    { value: "personal", label: t("page.play.report-kind.personal") },
    { value: "illegal", label: t("page.play.report-kind.illegal") },
    { value: "other", label: t("page.play.report-kind.other") },
  ];
  const send = async (): Promise<void> => {
    const answer = await reportBuild(props.address, kind(), text());
    setProblem("problem" in answer ? answer.problem : null);
    setSent("value" in answer);
  };
  return (
    <RLModal
      open={props.open}
      onUpdateOpen={props.onOpen}
      title={t("page.play.report-title")}
      description={t("page.play.report-about")}
    >
      <Show
        when={!sent()}
        fallback={
          <p class="text-default" role="status">
            {t("page.play.report-sent")}
          </p>
        }
      >
        <form
          class="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void send();
          }}
        >
          <Field label={t("page.play.report-what")}>
            <Pick
              label={t("page.play.report-what")}
              options={kinds()}
              value={kind()}
              onPick={setKind}
            />
          </Field>
          <Field label={t("page.play.report-more")}>
            <RLTextarea rows={4} value={text()} onUpdateValue={setText} />
          </Field>
          <Problem code={problem()} />
          <div class="flex gap-2">
            <RLButton type="submit" label={t("page.play.report-send")} />
            <RLButton
              variant="ghost"
              label={t("page.play.cancel")}
              onClick={() => props.onOpen(false)}
            />
          </div>
        </form>
      </Show>
    </RLModal>
  );
};
