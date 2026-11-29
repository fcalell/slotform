import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { SlotformConfig } from "../config.ts";
import { ConfigLoadError } from "./errors.ts";

let reloads = 0;

export function configUrl(configPath: string, reload = false): string {
	const url = pathToFileURL(resolve(configPath)).href;
	return reload ? `${url}?t=${reloads++}` : url;
}

export async function loadConfig(
	configPath: string,
	{ reload = false }: { reload?: boolean } = {},
): Promise<SlotformConfig> {
	const resolved = resolve(configPath);

	let mod: Record<string, unknown>;
	try {
		mod = await import(configUrl(configPath, reload));
	} catch (err) {
		throw new ConfigLoadError(
			`Could not load config at ${resolved}: ${err instanceof Error ? err.message : String(err)}`,
			err,
		);
	}

	const config: unknown = mod.default;

	if (!isSlotformConfig(config)) {
		throw new ConfigLoadError(`Invalid config at ${resolved}`);
	}

	return config;
}

function isSlotformConfig(value: unknown): value is SlotformConfig {
	if (typeof value !== "object" || value === null) return false;
	if (!("plugins" in value) || !Array.isArray(value.plugins)) return false;
	if (!("validate" in value) || typeof value.validate !== "function")
		return false;
	return true;
}
