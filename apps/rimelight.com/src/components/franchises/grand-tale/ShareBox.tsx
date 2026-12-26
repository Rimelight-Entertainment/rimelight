import { type Component, createSignal, For, Show } from "solid-js";
import { useNavigate } from "@solidjs/router";
import { t } from "@rimelight/i18n";
import { RLButton } from "@rimelight/ui/components/button/RLButton.tsx";
import { RLConfirm } from "@rimelight/ui/components/confirm/RLConfirm.tsx";
import { RLIcon } from "@rimelight/ui/components/icon/RLIcon.tsx";
import {
  buildUrl,
  createMe,
  deleteBuild,
  playUrl,
  saveBuild,
  signInHere,
  type Visibility,
} from "#content/builds";
import { PANEL, Pick, Problem } from "./play";
import { ProfileForm } from "./ProfileForm";

/** The last part of both editors: what is still missing, who sees it, and the button that sends it. */
export const ShareBox: Component<{
  /** Null for something new. */
  address: string | null;
  needs: { label: string; done: boolean }[];
  visibility: Visibility;
  onVisibility: (visibility: Visibility) => void;
  /** What is sent. */
  build: () => Record<string, unknown>;
  /** It is on the website now, so the draft isn't needed any more. */
  onSent: () => void;
}> = (props) => {
  const navigate = useNavigate();
  const [me, setMe] = createMe();
  const [sending, setSending] = createSignal(false);
  const [stopping, setStopping] = createSignal(false);
  const [problem, setProblem] = createSignal<string | null>(null);
  const ready = () => props.needs.every((need) => need.done);
  const send = async (): Promise<void> => {
    setSending(true);
    const answer = await saveBuild(props.address, props.build());
    setSending(false);
    if ("problem" in answer) return void setProblem(answer.problem);
    props.onSent();
    navigate(buildUrl(answer.value.address));
  };
  const stop = async (address: string): Promise<void> => {
    const answer = await deleteBuild(address);
    if ("problem" in answer) return void setProblem(answer.problem);
    props.onSent();
    navigate(playUrl("mine"));
  };
  return (
    <section class={`${PANEL} flex flex-col gap-4`}>
      <h2 class="text-xl font-bold text-highlighted">{t("page.play.editor.needs")}</h2>
      <ul class="flex flex-col gap-1 text-sm">
        <For each={props.needs}>
          {(need) => (
            <li class={`flex items-center gap-2 ${need.done ? "text-muted" : "text-highlighted"}`}>
              <RLIcon name={need.done ? "i-lucide-check" : "i-lucide-circle"} class="size-4" />
              {need.label}
            </li>
          )}
        </For>
      </ul>
      <Show
        when={me()}
        fallback={
          <Show when={me() === null}>
            <p class="flex flex-wrap items-center gap-3 text-sm text-default">
              {t("page.play.sign-in-first")}
              <RLButton
                label={t("page.play.sign-in")}
                onClick={() => window.location.assign(signInHere())}
              />
            </p>
          </Show>
        }
      >
        {(player) => (
          <Show
            when={player().name !== null}
            fallback={
              <>
                <p class="text-sm text-default">{t("page.play.account.pick-name")}</p>
                <ProfileForm me={player()} onSaved={setMe} />
              </>
            }
          >
            <div class="flex flex-wrap items-center gap-2">
              <Pick
                label={t("page.play.who-sees")}
                options={[
                  { value: "everyone", label: t("page.play.everyone") },
                  { value: "link", label: t("page.play.link-only") },
                  { value: "me", label: t("page.play.only-me") },
                ]}
                value={props.visibility}
                onPick={(value) => props.onVisibility(value as Visibility)}
              />
              <RLButton
                leadingIcon="i-lucide-share-2"
                disabled={!ready() || sending() || player().blocked}
                label={props.address ? t("page.play.editor.send") : t("page.play.editor.share")}
                onClick={() => void send()}
              />
              <Show when={props.address}>
                <RLButton
                  variant="ghost"
                  color="error"
                  label={t("page.play.editor.stop")}
                  onClick={() => setStopping(true)}
                />
              </Show>
            </div>
            <Show when={player().blocked}>
              <p class="text-sm text-error-500">{t("page.play.account.stopped")}</p>
            </Show>
          </Show>
        )}
      </Show>
      <Problem code={problem()} />
      <RLConfirm
        open={stopping()}
        onUpdateOpen={setStopping}
        color="error"
        title={t("page.play.editor.stop-title")}
        description={t("page.play.editor.stop-about")}
        actionLabel={t("page.play.editor.stop")}
        cancelLabel={t("page.play.editor.keep")}
        onConfirm={() => {
          if (props.address) void stop(props.address);
        }}
      />
    </section>
  );
};
