import type { Component } from "solid-js";
import { useHead } from "@solidjs/web";
import { createPageHead } from "@rimelight/seo/head";
import { t } from "@rimelight/i18n";
import { BuildList } from "#components/franchises/grand-tale/BuildList";
import { PlayPage } from "#components/franchises/grand-tale/play";

/** The decks that players share. */
export const DecksPage: Component = () => {
  useHead(() =>
    createPageHead({ title: t("page.play.decks"), description: t("page.play.decks-about") }),
  );
  return (
    <PlayPage>
      <BuildList kind="deck" />
    </PlayPage>
  );
};

export default DecksPage;
