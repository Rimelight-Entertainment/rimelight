// Paths, viewports and the story list shared by capture.ts and compare.ts (README 5.5).
// Plain Node type stripping: no enums, no parameter properties, `.ts` import suffixes.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const GALLERY_ROOT = fileURLToPath(new URL("../../", import.meta.url));
/** The prerendered static gallery (`pnpm build`). */
export const DIST = join(GALLERY_ROOT, "dist");
export const OUT = join(GALLERY_ROOT, "parity-out");
export const WEB_OUT = join(OUT, "web");
export const SLINT_OUT = join(OUT, "slint");
export const DIFF_OUT = join(OUT, "diff");
export const REPORT_JSON = join(OUT, "report.json");
export const REPORT_HTML = join(OUT, "report.html");
export const THRESHOLDS = join(GALLERY_ROOT, "parity-thresholds.json");
/** Generated from spec/stories by packages/design/generate.ts. */
export const STORIES_JSON = join(GALLERY_ROOT, "../../packages/design/generated/stories.json");

export const THEMES = ["light", "dark"];
export const VIEWPORT_NAMES = ["desktop", "tablet", "phone"];
/** Browser viewport per name. Widths match VIEWPORT_WIDTH in src/model.ts (desktop fills the stage). */
export const VIEWPORTS: Record<string, { width: number; height: number }> = {
  desktop: { width: 1280, height: 800 },
  tablet: { width: 834, height: 1112 },
  phone: { width: 390, height: 844 },
};

/** Component specs: a component excluded on Slint (platforms.slint "excluded") has a web-only story. */
const COMPONENT_SPECS = join(GALLERY_ROOT, "../../packages/design/spec/components");

export function isExcludedOnSlint(component: string): boolean {
  const path = join(COMPONENT_SPECS, `${component}.json`);
  if (!existsSync(path)) return false;
  const spec = JSON.parse(readFileSync(path, "utf8")) as { platforms?: { slint?: string } };
  return spec.platforms?.slint === "excluded";
}

export interface StepJson {
  do: string;
  path: number[];
  key?: string;
}

export interface StoryJson {
  id: string;
  title: string;
  component: string;
  variants: { id: string; title: string; steps: StepJson[] }[];
}

export interface CaseRef {
  story: string;
  title: string;
  variant: string;
  theme: string;
  viewport: string;
  steps: StepJson[];
}

/** Every story x variant x theme x viewport, in stable order. */
export function loadCases(): { stories: StoryJson[]; cases: CaseRef[] } {
  const file = JSON.parse(readFileSync(STORIES_JSON, "utf8")) as {
    schema: number;
    stories: StoryJson[];
  };
  if (file.schema !== 1)
    throw new Error(`stories.json schema ${file.schema} is not supported by the parity pipeline`);
  const cases: CaseRef[] = [];
  for (const story of file.stories) {
    for (const variant of story.variants) {
      for (const theme of THEMES) {
        for (const viewport of VIEWPORT_NAMES) {
          cases.push({
            story: story.id,
            title: story.title,
            variant: variant.id,
            theme,
            viewport,
            steps: variant.steps,
          });
        }
      }
    }
  }
  return { stories: file.stories, cases };
}

/** `<root>/<story id>/<variant>.<theme>.<viewport>.<ext>`; story ids keep their slashes as folders. */
export function casePath(
  root: string,
  c: { story: string; variant: string; theme: string; viewport: string },
  ext: string,
): string {
  return join(root, c.story, `${c.variant}.${c.theme}.${c.viewport}.${ext}`);
}
