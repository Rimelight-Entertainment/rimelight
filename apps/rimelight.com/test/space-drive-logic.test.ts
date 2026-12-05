import { describe, expect, it } from "vite-plus/test";
import {
  TAG_NAME_MAX,
  assignmentOf,
  canonicalDriveId,
  driveParam,
  employeeParam,
  permissionsOf,
  roleNameOf,
  rolePatchOf,
  tagOf,
  tagPatchOf,
  transferAllowed,
  applyDriveMedia,
  CMS_SCOPE,
  allowedDriveUris,
  collectDriveUris,
  diffDriveRefs,
  driveRefAllowed,
  driveRefViolation,
  driveUriFor,
  englishText,
  parseDriveRef,
  parseDriveUri,
  publicDrivePath,
  folderIdNamed,
  issueFolderPath,
  issueRefTitle,
  migrationLimitOf,
  sameUploadedFile,
} from "../src/space/drive-logic";

const ID = "7f9c2b1e-3a4d-4e5f-8a9b-0c1d2e3f4a5b";
const OTHER = "0b1f0c2d-3e4f-4a5b-8c6d-7e8f9a0b1c2d";
const PROJECT = "1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f";
const OTHER_PROJECT = "2d3e4f5a-6b7c-4d8e-9fa0-1b2c3d4e5f60";
const ME = "3e4f5a6b-7c8d-4e9f-8a0b-2c3d4e5f6a7b";
const THEM = "4f5a6b7c-8d9e-4f0a-9b1c-3d4e5f6a7b8c";

describe("canonicalDriveId", () => {
  it("keeps user, project and org ids in their one spelling, lower-casing uuids", () => {
    expect(canonicalDriveId(`user:${ID}`)).toBe(`user:${ID}`);
    expect(canonicalDriveId(`project:${ID.toUpperCase()}`)).toBe(`project:${ID}`);
    expect(canonicalDriveId("org:org")).toBe("org:org");
  });

  it("refuses unknown kinds, bad uuids, an org subject other than org, and empty subjects", () => {
    expect(canonicalDriveId(`team:${ID}`)).toBeNull();
    expect(canonicalDriveId("user:not-a-uuid")).toBeNull();
    expect(canonicalDriveId("org:acme")).toBeNull();
    expect(canonicalDriveId("project:")).toBeNull();
    expect(canonicalDriveId("nocolon")).toBeNull();
  });
});

describe("driveParam", () => {
  it("requires a canonical drive id", () => {
    expect(driveParam(undefined)).toEqual({ ok: false, message: expect.any(String) });
    expect(driveParam("   ")).toEqual({ ok: false, message: expect.any(String) });
    expect(driveParam(`project:${ID}`)).toEqual({ ok: true, value: `project:${ID}` });
    expect(driveParam("bogus")).toEqual({ ok: false, message: expect.any(String) });
  });
});

describe("roleNameOf and permissionsOf", () => {
  it("trims a role name and bounds its length", () => {
    expect(roleNameOf("  Reviewer ")).toEqual({ ok: true, value: "Reviewer" });
    expect(roleNameOf("   ").ok).toBe(false);
    expect(roleNameOf("x".repeat(41)).ok).toBe(false);
    expect(roleNameOf(7).ok).toBe(false);
  });

  it("accepts a non-empty list of distinct known permissions, in the order sent", () => {
    expect(permissionsOf(["drive.view", "drive.upload"])).toEqual({
      ok: true,
      value: ["drive.view", "drive.upload"],
    });
  });

  it("refuses an empty list, an unknown name, a duplicate, and a non-list", () => {
    expect(permissionsOf([]).ok).toBe(false);
    expect(permissionsOf("drive.view").ok).toBe(false);
    expect(permissionsOf(["drive.view", "drive.destroy"])).toEqual({
      ok: false,
      message: "drive.destroy is not a drive permission.",
    });
    expect(permissionsOf(["drive.view", "drive.view"]).ok).toBe(false);
  });

  it("checks a role patch: at least one field, each one valid", () => {
    expect(rolePatchOf({}).ok).toBe(false);
    expect(rolePatchOf({ name: "Lead" })).toEqual({ ok: true, value: { name: "Lead" } });
    expect(rolePatchOf({ permissions: ["drive.tag"] })).toEqual({
      ok: true,
      value: { permissions: ["drive.tag"] },
    });
    expect(rolePatchOf({ permissions: ["nope"] }).ok).toBe(false);
  });
});

describe("tagOf and tagPatchOf", () => {
  it("defaults colour to null and sort to 0, and lower-cases a hex colour", () => {
    expect(tagOf({ name: " Invoice " })).toEqual({
      ok: true,
      value: { name: "Invoice", color: null, sort: 0 },
    });
    expect(tagOf({ name: "Urgent", color: "#FF0000", sort: 3 })).toEqual({
      ok: true,
      value: { name: "Urgent", color: "#ff0000", sort: 3 },
    });
  });

  it("refuses a bad colour, a sort out of range, and a name that is too long", () => {
    expect(tagOf({ name: "a", color: "red" }).ok).toBe(false);
    expect(tagOf({ name: "a", sort: -1 }).ok).toBe(false);
    expect(tagOf({ name: "a", sort: 1.5 }).ok).toBe(false);
    expect(tagOf({ name: "x".repeat(TAG_NAME_MAX + 1) }).ok).toBe(false);
    expect(tagOf({}).ok).toBe(false);
  });

  it("lets a patch clear the colour and refuses an empty patch", () => {
    expect(tagPatchOf({ color: null })).toEqual({ ok: true, value: { color: null } });
    expect(tagPatchOf({ sort: 2, name: "B" })).toEqual({ ok: true, value: { name: "B", sort: 2 } });
    expect(tagPatchOf({}).ok).toBe(false);
  });
});

describe("assignmentOf and employeeParam", () => {
  it("needs both uuids in the body", () => {
    expect(assignmentOf({ employee_id: ID, role_id: OTHER })).toEqual({
      ok: true,
      value: { employeeId: ID, roleId: OTHER },
    });
    expect(assignmentOf({ employee_id: ID }).ok).toBe(false);
    expect(assignmentOf({ employee_id: "x", role_id: OTHER }).ok).toBe(false);
  });

  it("reads the employee query parameter as a uuid", () => {
    expect(employeeParam(ID.toUpperCase())).toEqual({ ok: true, value: ID });
    expect(employeeParam(undefined).ok).toBe(false);
  });
});

describe("transferAllowed", () => {
  it("allows org to project and org to user, copy or move", () => {
    expect(transferAllowed("org", "project", "copy")).toBe(true);
    expect(transferAllowed("org", "project", "move")).toBe(true);
    expect(transferAllowed("org", "user", "copy")).toBe(true);
    expect(transferAllowed("org", "user", "move")).toBe(true);
  });

  it("allows project to user by copy only", () => {
    expect(transferAllowed("project", "user", "copy")).toBe(true);
    expect(transferAllowed("project", "user", "move")).toBe(false);
  });

  it("refuses every other pair", () => {
    expect(transferAllowed("project", "project", "copy")).toBe(false);
    expect(transferAllowed("project", "org", "copy")).toBe(false);
    expect(transferAllowed("user", "org", "copy")).toBe(false);
    expect(transferAllowed("user", "project", "move")).toBe(false);
    expect(transferAllowed("org", "org", "copy")).toBe(false);
  });
});

const FILE = "0b1f0c2d-3e4f-4a5b-8c6d-7e8f9a0b1c2d";
const FILE2 = "1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f";

describe("org drive references", () => {
  it("builds and parses drive://org:org/<fileId>", () => {
    expect(driveUriFor(FILE)).toBe(`drive://org:org/${FILE}`);
    expect(parseDriveUri(driveUriFor(FILE))).toEqual({ fileId: FILE });
  });

  it("refuses any other drive, an upper-case or malformed id, and non-strings", () => {
    expect(parseDriveUri(`drive://user:${FILE}/${FILE}`)).toBeNull();
    expect(parseDriveUri(`drive://org:org/${FILE.toUpperCase()}`)).toBeNull();
    expect(parseDriveUri("drive://org:org/not-a-uuid")).toBeNull();
    expect(parseDriveUri(`drive://org:org/${FILE}/extra`)).toBeNull();
    expect(parseDriveUri(`/v1/drive-public/org%3Aorg/${FILE}/a.png`)).toBeNull();
    expect(parseDriveUri(42)).toBeNull();
  });

  it("builds the public path with the name encoded", () => {
    expect(publicDrivePath(FILE, "a b.png")).toBe(`/v1/drive-public/org%3Aorg/${FILE}/a%20b.png`);
  });

  it("collects each distinct reference from nested JSON", () => {
    const uri = driveUriFor(FILE);
    const found = collectDriveUris({
      blocks: [
        { type: "ImageBlock", props: { src: uri } },
        { children: [{ props: { src: uri } }] },
      ],
      properties: { hero: driveUriFor(FILE2), other: "https://example.com" },
    });
    expect(found.sort()).toEqual([driveUriFor(FILE), driveUriFor(FILE2)].sort());
  });

  it("diffs old and new references: upsert the new, remove the dropped", () => {
    const a = driveUriFor(FILE);
    const b = driveUriFor(FILE2);
    expect(diffDriveRefs([], [a])).toEqual({ upsert: [a], remove: [] });
    expect(diffDriveRefs([a], [])).toEqual({ upsert: [], remove: [a] });
    expect(diffDriveRefs([a, b], [b])).toEqual({ upsert: [b], remove: [a] });
    expect(diffDriveRefs([a], [a])).toEqual({ upsert: [a], remove: [] });
  });

  it("finds references of any drive, also inside running text", () => {
    const userRef = `drive://user:${ME}/${FILE}`;
    const projectRef = `drive://project:${PROJECT}/${FILE2}`;
    expect(parseDriveRef(userRef)).toEqual({ driveId: `user:${ME}`, fileId: FILE });
    expect(parseDriveRef(projectRef)).toEqual({ driveId: `project:${PROJECT}`, fileId: FILE2 });
    expect(parseDriveRef(`drive://project:${PROJECT.toUpperCase()}/${FILE}`)).toBeNull();
    expect(parseDriveRef(`drive://org:org/${FILE.toUpperCase()}`)).toBeNull();
    const text = `see ${projectRef}, and (${driveUriFor(FILE)}).`;
    expect(collectDriveUris(text).sort()).toEqual([projectRef, driveUriFor(FILE)].sort());
  });

  describe("drive reference scope", () => {
    const project = { owner: "project" as const, projectId: PROJECT };
    const personal = { owner: "personal" as const, userId: ME };

    it("lets project content name its project's drive and the org drive, and nothing else", () => {
      expect(driveRefAllowed(project, `drive://project:${PROJECT}/${FILE}`)).toBe(true);
      expect(driveRefAllowed(project, driveUriFor(FILE))).toBe(true);
      expect(driveRefAllowed(project, `drive://project:${OTHER_PROJECT}/${FILE}`)).toBe(false);
      expect(driveRefAllowed(project, `drive://user:${ME}/${FILE}`)).toBe(false);
    });

    it("lets personal content name the owner's drive and the org drive, and nothing else", () => {
      expect(driveRefAllowed(personal, `drive://user:${ME}/${FILE}`)).toBe(true);
      expect(driveRefAllowed(personal, driveUriFor(FILE))).toBe(true);
      expect(driveRefAllowed(personal, `drive://user:${THEM}/${FILE}`)).toBe(false);
      expect(driveRefAllowed(personal, `drive://project:${PROJECT}/${FILE}`)).toBe(false);
    });

    it("lets org content name only the org drive", () => {
      expect(driveRefAllowed(CMS_SCOPE, driveUriFor(FILE))).toBe(true);
      expect(driveRefAllowed(CMS_SCOPE, `drive://project:${PROJECT}/${FILE}`)).toBe(false);
      expect(driveRefAllowed(CMS_SCOPE, `drive://user:${ME}/${FILE}`)).toBe(false);
    });

    it("refuses anything that is not a drive reference", () => {
      expect(driveRefAllowed(project, "https://example.com/x")).toBe(false);
      expect(driveRefAllowed(CMS_SCOPE, `drive://org:org/${FILE}/extra`)).toBe(false);
    });

    it("reports the first violation, or null when every reference is allowed", () => {
      const bad = `drive://user:${THEM}/${FILE2}`;
      expect(driveRefViolation(personal, [driveUriFor(FILE), bad])).toBe(bad);
      expect(driveRefViolation(personal, [driveUriFor(FILE)])).toBeNull();
      expect(driveRefViolation(personal, [])).toBeNull();
    });

    it("keeps only the references the scope may use, from any value", () => {
      const value = {
        blocks: [{ props: { src: driveUriFor(FILE) } }],
        text: `a ${driveUriFor(FILE2)} b drive://user:${THEM}/${FILE} c`,
      };
      expect(allowedDriveUris(CMS_SCOPE, value).sort()).toEqual(
        [driveUriFor(FILE), driveUriFor(FILE2)].sort(),
      );
    });
  });

  it("gives the public view: URLs for public files, dropped blocks for private or missing ones", () => {
    const pub = driveUriFor(FILE);
    const priv = driveUriFor(FILE2);
    const gone = driveUriFor("2d3e4f5a-6b7c-4d8e-9fa0-1b2c3d4e5f60");
    const states = new Map([
      [
        pub,
        {
          state: "public" as const,
          url: publicDrivePath(FILE, "a.png"),
          name: "a.png",
          mime: "image/png",
          width: null,
          height: null,
        },
      ],
      [priv, { state: "private" as const, name: "b.png" }],
      [gone, { state: "missing" as const }],
    ]);
    const view = applyDriveMedia(
      {
        blocks: [
          { id: "1", type: "ImageBlock", props: { src: pub, alt: "x" } },
          { id: "2", type: "ImageBlock", props: { src: priv } },
          {
            id: "3",
            type: "Section",
            props: {},
            children: [
              { id: "4", props: { src: gone } },
              { id: "5", props: { src: pub } },
            ],
          },
        ],
        properties: { hero: pub, secret: priv },
      },
      states,
    );
    expect(view.blocks).toEqual([
      { id: "1", type: "ImageBlock", props: { src: publicDrivePath(FILE, "a.png"), alt: "x" } },
      {
        id: "3",
        type: "Section",
        props: {},
        children: [{ id: "5", props: { src: publicDrivePath(FILE, "a.png") } }],
      },
    ]);
    expect(view.properties).toEqual({ hero: publicDrivePath(FILE, "a.png") });
  });

  it("reads the English text of a localized title", () => {
    expect(englishText({ en: "Home", es: "Inicio" })).toBe("Home");
    expect(englishText({ es: "Inicio" })).toBe("Inicio");
    expect(englishText("Plain")).toBe("Plain");
    expect(englishText(null)).toBe("");
  });
});

describe("issue attachments in the project drive", () => {
  it("places an issue's attachments in Issues/<KEY>", () => {
    expect(issueFolderPath("EMB-12")).toEqual(["Issues", "EMB-12"]);
  });

  it("titles an issue reference with its key and summary, trimmed and capped at 200 characters", () => {
    expect(issueRefTitle("EMB-12", "  Crash on load ")).toBe("EMB-12 Crash on load");
    expect(issueRefTitle("EMB-12", "")).toBe("EMB-12");
    const long = issueRefTitle("EMB-12", "é".repeat(500));
    expect(Array.from(long)).toHaveLength(200);
    expect(long.startsWith("EMB-12 é")).toBe(true);
  });

  it("finds a folder by its exact name, or nothing", () => {
    const folders = [
      { id: "f1", name: "Issues" },
      { id: "f2", name: "issues" },
    ];
    expect(folderIdNamed(folders, "Issues")).toBe("f1");
    expect(folderIdNamed(folders, "EMB-12")).toBeNull();
  });

  it("reuses only a ready, live file with the same name and size", () => {
    const base = { id: "a", name: "log.txt", size: 5, uploadState: "ready", trashedAt: null };
    expect(sameUploadedFile([base], "log.txt", 5)).toBe("a");
    expect(sameUploadedFile([{ ...base, size: 6 }], "log.txt", 5)).toBeNull();
    expect(sameUploadedFile([{ ...base, uploadState: "pending" }], "log.txt", 5)).toBeNull();
    expect(sameUploadedFile([{ ...base, trashedAt: 1 }], "log.txt", 5)).toBeNull();
    expect(sameUploadedFile([base], "other.txt", 5)).toBeNull();
  });

  it("reads the migration batch limit: default 5, whole numbers 1 to 20", () => {
    expect(migrationLimitOf(undefined)).toEqual({ ok: true, value: 5 });
    expect(migrationLimitOf("20")).toEqual({ ok: true, value: 20 });
    expect(migrationLimitOf("1")).toEqual({ ok: true, value: 1 });
    expect(migrationLimitOf("0").ok).toBe(false);
    expect(migrationLimitOf("21").ok).toBe(false);
    expect(migrationLimitOf("2.5").ok).toBe(false);
    expect(migrationLimitOf("many").ok).toBe(false);
  });
});
