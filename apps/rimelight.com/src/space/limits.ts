/**
 * Rimelight Space's limits, in one place. The drive module (@rimelight/drive) never hardcodes a limit: it reads
 * DRIVE_LIMITS through the DriveHost, and the canvases read CANVAS_QUOTA. Change a number here, not in a route.
 */
import type { DriveKind, DriveLimits } from "@rimelight/drive/types";

const MIB = 1024 * 1024;
const GIB = 1024 * MIB;

/** Drive storage quota per drive kind. A personal drive is 5 GiB; a project or the org drive is 500 GiB. */
const DRIVE_QUOTA_BYTES: Readonly<Record<DriveKind, number>> = {
  user: 5 * GIB,
  project: 500 * GIB,
  org: 500 * GIB,
};

export const DRIVE_LIMITS: DriveLimits = {
  quotaBytes: (kind: DriveKind): number => DRIVE_QUOTA_BYTES[kind],
  /** The largest single file: 5 GiB. */
  maxFileBytes: 5 * GIB,
  /** The size of each part of a resumable upload (the last one may be smaller). */
  partBytes: 50 * MIB,
  /** Trashed items are purged after this many days. */
  trashRetentionDays: 30,
};

/**
 * Canvas quotas: the bytes of image and video assets a person (user scope) or a project may hold across their
 * canvases. Read by canvas-access.ts (quotaUsage) and the canvas asset routes.
 */
export const CANVAS_QUOTA = {
  /** Quota for a personal canvas: 1 GiB. */
  userBytes: 1 * GIB,
  /** Quota for a project's canvases: 10 GiB. */
  projectBytes: 10 * GIB,
} as const;
