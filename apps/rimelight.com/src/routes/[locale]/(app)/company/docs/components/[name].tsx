import type { Component } from "solid-js";
import { useParams } from "@solidjs/router";
import { ComponentDocPage } from "#components/docs/ComponentDocPage";

/** /company/docs/components/<name>: the default page of a design component (no CMS entry needed). */
export const ComponentDocsPage: Component = () => {
  const params = useParams<{ locale: string; name: string }>();
  return <ComponentDocPage name={params.name} />;
};

export default ComponentDocsPage;
