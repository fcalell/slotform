import type { MigrationRun } from "../migrations/history.ts";
import type { DbSettings } from "../types.ts";
import type { SeedPlan } from "./seed.ts";

export const NOTHING_COMMITTED =
	"No migrations to build the scratch database from: run `slotform db generate`.";

/** The review of a change that drops, given the lines that describe it: it returns to go ahead, and throws to change nothing. */
export type ReviewDrops = (plan: string[]) => Promise<void>;

export interface MigrationStatus {
	target: string;
	lines: string[];
	problem: string | null;
}

/** One thing `slotform db check` verifies: `run` formats its problem, or returns null. */
export interface MigrationCheck {
	problem: string;
	code: string;
	pass: string;
	run(): string | null | Promise<string | null>;
}

/** A database a serve built for itself: the variables that point the app at it, and what a serve that keeps nothing removes once its servers stopped. */
export interface ScratchDatabase {
	env: Record<string, string>;
	leaves?: { label: string; remove(): Promise<void> };
}

/** What the `slotform db` commands, the dev server and a serve do with the app's one local database, whichever it is. */
export interface DatabaseTooling {
	target(): string;
	push(review: ReviewDrops): Promise<void>;
	generate(
		review: ReviewDrops,
		options: { custom: boolean; name?: string },
	): Promise<{ name: string }[]>;
	apply(): Promise<MigrationRun | null>;
	status(): Promise<MigrationStatus>;
	checks: readonly MigrationCheck[];
	reset(review: ReviewDrops): Promise<void>;
	planSeed(options: { prune: boolean }): Promise<SeedPlan | null>;
	executeSeed(plan: SeedPlan): Promise<void>;
	scratch(serve: {
		dir: string;
		state: string;
		entry: boolean;
	}): Promise<ScratchDatabase>;
}

export async function databaseTooling(
	cwd: string,
	settings: DbSettings,
	env: NodeJS.ProcessEnv,
): Promise<DatabaseTooling> {
	if (settings.dialect === "postgres") {
		const { postgresTooling } = await import("./postgres/tooling.ts");
		return postgresTooling(cwd, settings, env);
	}
	if (settings.dialect === "d1") {
		const { d1Tooling } = await import("./d1/tooling.ts");
		return d1Tooling(cwd, settings, env);
	}
	const { fileTooling } = await import("./file/tooling.ts");
	return fileTooling(cwd, settings, env);
}
