import type { Component } from "solid-js";
import { useHead } from "@solidjs/web";
import { createPageHead } from "@rimelight/seo/head";
import { t } from "@rimelight/i18n";
import { BuildList } from "#components/franchises/grand-tale/BuildList";
import { PlayPage } from "#components/franchises/grand-tale/play";

/** The guides that players share. */
export const GuidesPage: Component = () => {
  useHead(() =>
    createPageHead({ title: t("page.play.guides"), description: t("page.play.guides-about") }),
  );
  return (
    <PlayPage>
      <BuildList kind="guide" />
    </PlayPage>
  );
};

export default GuidesPage;
