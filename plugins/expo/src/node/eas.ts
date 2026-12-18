import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { SlotformError } from "@slotform/cli/errors";
import { z } from "zod";

export const EAS_FILE = "eas.json";

const profileSchema = z.looseObject({
	extends: z.string().min(1).optional(),
	channel: z.string().min(1).optional(),
	environment: z.string().min(1).optional(),
});

const easSchema = z.looseObject({
	build: z.record(z.string(), profileSchema).optional(),
});

type RawProfile = z.infer<typeof profileSchema>;

export interface EasProfile {
	name: string;
	channel: string | null;
	environment: string | null;
}

function resolveProfile(
	raw: Record<string, RawProfile>,
	name: string,
	seen: string[],
): EasProfile {
	const own = raw[name];
	if (!own) {
		throw new SlotformError(
			`${EAS_FILE}: build profile "${seen.at(-1)}" extends "${name}", which ${EAS_FILE} does not define.`,
			"EAS_PROFILE",
		);
	}
	if (seen.includes(name)) {
		throw new SlotformError(
			`${EAS_FILE}: build profiles extend each other in a cycle (${[...seen, name].join(" -> ")}).`,
			"EAS_PROFILE",
		);
	}
	const base = own.extends
		? resolveProfile(raw, own.extends, [...seen, name])
		: null;
	return {
		name: seen[0] ?? name,
		channel: own.channel ?? base?.channel ?? null,
		environment: own.environment ?? base?.environment ?? null,
	};
}

export function readEasProfiles(cwd: string): EasProfile[] {
	const file = join(cwd, EAS_FILE);
	if (!existsSync(file)) {
		throw new SlotformError(
			`No ${EAS_FILE} in ${cwd}: EAS builds and updates read their profiles from it. Run \`npx eas build:configure\` or restore it.`,
			"EAS_MISSING",
		);
	}
	const parsed = easSchema.safeParse(JSON.parse(readFileSync(file, "utf8")));
	if (!parsed.success) {
		throw new SlotformError(
			`${EAS_FILE} does not parse: ${parsed.error.message}`,
			"EAS_INVALID",
		);
	}
	const raw = parsed.data.build ?? {};
	return Object.keys(raw).map((name) => resolveProfile(raw, name, []));
}

export function easProfile(cwd: string, name: unknown): EasProfile {
	const profiles = readEasProfiles(cwd);
	const names = profiles.map((p) => p.name).join(", ") || "none";
	if (typeof name !== "string") {
		throw new SlotformError(
			`Name the EAS build profile with --profile. ${EAS_FILE} defines: ${names}.`,
			"EAS_PROFILE",
		);
	}
	const profile = profiles.find((p) => p.name === name);
	if (!profile) {
		throw new SlotformError(
			`${EAS_FILE} defines no build profile "${name}". It defines: ${names}.`,
			"EAS_PROFILE",
		);
	}
	return profile;
}

const publicConfigSchema = z.looseObject({
	slug: z.string(),
	owner: z.string().optional(),
	runtimeVersion: z.unknown().optional(),
	extra: z
		.looseObject({
			eas: z.looseObject({ projectId: z.string().optional() }).optional(),
		})
		.optional(),
});

export interface PublishedProject {
	slug: string;
	owner: string | null;
	projectId: string | null;
	runtimeVersion: string;
}

export function publicConfig(
	cwd: string,
	env: NodeJS.ProcessEnv,
): PublishedProject {
	const result = spawnSync(
		"npx",
		["expo", "config", "--json", "--type", "public"],
		{ cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
	);
	if (result.error || result.status !== 0) {
		throw new SlotformError(
			"`expo config` failed, so the update cannot be reviewed against the app's resolved config.",
			"EXPO_CONFIG",
		);
	}
	const config = publicConfigSchema.parse(JSON.parse(result.stdout));
	return {
		slug: config.slug,
		owner: config.owner ?? null,
		projectId: config.extra?.eas?.projectId ?? null,
		runtimeVersion:
			config.runtimeVersion === undefined
				? "(none: set runtimeVersion in app.json)"
				: JSON.stringify(config.runtimeVersion),
	};
}
