import type { RouteSectionProps } from "@solidjs/router";
import { PlayNav } from "#components/franchises/grand-tale/play";
import WikiSidebar from "#components/franchises/grand-tale/WikiSidebar";

export default function WikiRouteLayout(props: RouteSectionProps) {
  return (
    <div class="mx-auto max-w-7xl px-4 py-8">
      <PlayNav />
      <div class="flex flex-col lg:flex-row gap-8">
        <aside class="w-full lg:w-64 shrink-0">
          <WikiSidebar />
        </aside>
        <div class="flex-1 min-w-0">{props.children}</div>
      </div>
    </div>
  );
}
