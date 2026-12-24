import type { Gate, TitleRules } from "#space/game-content-logic.ts";

/**
 * The Grand Estate's rules on the web API. Costs, rewards, tiers and conditions come from the release the game server names,
 * so the game server only says what the player wants to do.
 */

/** A facility the player has never levelled is at this tier. */
export const ESTATE_MIN_TIER = 1;

/** What a per-tier list has for a tier. Undefined when the list doesn't reach the tier. */
export function atTier<T>(perTier: readonly T[], tier: number): T | undefined {
  return perTier[tier - 1];
}

/** Whether a run has concluded at a moment. It concludes at its end, and stays concluded until it is claimed. */
export function hasConcluded(endsAt: Date, now: Date): boolean {
  return now.getTime() >= endsAt.getTime();
}

/** The most researches that can run at once. Each research counts once. */
export const MAX_PARALLEL_RESEARCH = 5;

/** Whether another research may start, given how many are already running. */
export function canStartResearch(running: number): boolean {
  return running >= 0 && running < MAX_PARALLEL_RESEARCH;
}

/** The player's stored state that a gate reads. The route fills it from the database, inside the change's transaction. */
export type GateState = {
  /** The tier of each facility the player has a row for. A facility with no row has never been levelled, so it is tier 1. */
  facilityTiers: ReadonlyMap<string, number>;
  /** The research ids the player has completed. */
  completedResearch: ReadonlySet<string>;
  /** The level of each proficiency in the release. */
  levels: ReadonlyMap<string, number>;
  /** The amount held of each currency in the release. */
  balances: ReadonlyMap<string, number>;
};

export type GateReason =
  | "below-tier"
  | "not-completed"
  | "below-level"
  | "below-balance"
  | "unknown";

/**
 * Why a list of conditions doesn't hold, or null when it does: the reason of the first that fails. When nothing in an "any of"
 * holds, its first condition is the reason. A condition on something that isn't in the release fails. The game's GTGateRules
 * follows the same rules.
 */
export function gateFailure(conditions: readonly Gate[], state: GateState): GateReason | null {
  for (const condition of conditions) {
    const reason = conditionFailure(condition, state);
    if (reason !== null) return reason;
  }
  return null;
}

function conditionFailure(condition: Gate, state: GateState): GateReason | null {
  const atLeast = (held: number | undefined, wanted: number, below: GateReason) =>
    held === undefined ? "unknown" : held >= wanted ? null : below;
  switch (condition.case) {
    case "all_of":
      return gateFailure(condition.conditions ?? [], state);
    case "any_of": {
      const reasons = (condition.conditions ?? []).map((each) => conditionFailure(each, state));
      return reasons.includes(null) ? null : (reasons[0] ?? "unknown");
    }
    case "research_done":
      return state.completedResearch.has(condition.research) ? null : "not-completed";
    case "facility_tier":
      return atLeast(
        state.facilityTiers.get(condition.facility) ?? ESTATE_MIN_TIER,
        condition.at_least,
        "below-tier",
      );
    case "proficiency_level":
      return atLeast(state.levels.get(condition.proficiency), condition.at_least, "below-level");
    case "balance":
      return atLeast(state.balances.get(condition.currency), condition.at_least, "below-balance");
    default:
      return "unknown";
  }
}

/**
 * The curve that turns a proficiency's experience into levels, the same record the game uses. The number of a level is the
 * experience it needs, and the level below the first one needs none.
 */
const PROFICIENCY_CURVE = "ff1a4895-bd21-4f19-939c-bc9a672a913b";

/** The level a total experience reaches in a proficiency. Undefined when the release has no curve for it. */
export function proficiencyLevel(rules: TitleRules, experience: number): number | undefined {
  const curve = rules.curves[PROFICIENCY_CURVE];
  if (curve === undefined) return undefined;
  const reached = curve.values.findIndex((needed) => experience < needed);
  return curve.first - 1 + (reached === -1 ? curve.values.length : reached);
}
