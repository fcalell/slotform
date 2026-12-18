import { existsSync, readdirSync, statSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import type { PreviewGlobal } from "../types.ts";
import { ASKABLE_WIDTHS, WIDTHS } from "../widths.ts";
import { globalTag, screenTitle, stateTag } from "./screens.ts";

export function parseList(value: unknown): string[] {
	if (typeof value !== "string") return [];
	return value
		.split(",")
		.map((item) => item.trim())
		.filter(Boolean);
}

export function pick(flag: string, value: unknown, allowed: readonly string[]) {
	const items = parseList(value);
	const unknown = items.filter((item) => !allowed.includes(item));
	if (unknown.length > 0) {
		throw new Error(
			`--${flag}: ${unknown.join(", ")} is not one of ${allowed.join(", ")}`,
		);
	}
	return allowed.filter((item) => items.length === 0 || items.includes(item));
}

export function parseWidths(value: unknown): number[] {
	if (parseList(value).length === 0) return [...WIDTHS];
	return pick("width", value, ASKABLE_WIDTHS.map(String)).map(Number);
}

export function globalExcludes(
	globals: PreviewGlobal[],
	name: string,
	value: unknown,
): string[] {
	const requested = parseList(value);
	if (requested.length === 0) return [];
	const global = globals.find((g) => g.name === name);
	if (!global) {
		throw new Error(`--${name}: the app contributes no ${name} toolbar global`);
	}
	const checked = global.checked ?? [global.default];
	const kept = pick(name, value, checked);
	return checked
		.filter((v) => !kept.includes(v))
		.map((v) => globalTag(name, v));
}

export function stateExcludes(
	value: unknown,
	states: readonly string[],
): string[] {
	const kept = pick("state", value, states);
	return states.filter((s) => !kept.includes(s)).map(stateTag);
}

export function selectScreens(routeIds: string[], value: unknown): string[] {
	const wanted = parseList(value);
	const chosen = new Set<string>();
	const unknown: string[] = [];
	for (const want of wanted) {
		const found = routeIds.filter(
			(id) =>
				id === want ||
				[want, `Screens/${want}`].some(
					(title) => screenTitle(id).toLowerCase() === title.toLowerCase(),
				),
		);
		if (found.length === 0) unknown.push(want);
		for (const id of found) chosen.add(id);
	}
	if (unknown.length > 0) {
		throw new Error(
			`--screen: ${unknown.join(", ")} names no screen; screens: ${routeIds.map((id) => `${id} (${screenTitle(id).replace(/^Screens\//, "")})`).join(", ")}`,
		);
	}
	return [...chosen];
}

export interface RunSelection {
	widths: number[];
	exclude: string[];
	shots: string | null;
	full: boolean;
	open: string | null;
	search: string | null;
}

export function parseShots(value: unknown, cwd: string): string | null {
	if (value === undefined) return null;
	if (typeof value !== "string" || value.trim() === "") {
		throw new Error("--shots: name the directory to save the screenshots in");
	}
	const dir = resolve(cwd, value.trim());
	const inside = relative(cwd, dir);
	if (inside === "" || inside.startsWith("..") || isAbsolute(inside)) {
		throw new Error(
			`--shots: ${dir} is not a directory inside the app (${cwd}); Vitest writes screenshots only within it`,
		);
	}
	return dir;
}

export function shotsSince(dir: string, since: number): string[] {
	if (!existsSync(dir)) return [];
	return readdirSync(dir, { recursive: true, encoding: "utf8" })
		.filter((file) => file.endsWith(".png"))
		.map((file) => join(dir, file))
		.filter((path) => statSync(path).mtimeMs >= since)
		.sort();
}

export const WIDTHS_ENV = "SLOTFORM_SCREENS_WIDTHS";
export const EXCLUDE_ENV = "SLOTFORM_SCREENS_EXCLUDE";
export const SHOTS_ENV = "SLOTFORM_SCREENS_SHOTS";
export const FULL_ENV = "SLOTFORM_SCREENS_FULL";
export const OPEN_ENV = "SLOTFORM_SCREENS_OPEN";
const SEARCH_ENV = "SLOTFORM_SCREENS_SEARCH";

export function selectionEnv(selection: RunSelection): Record<string, string> {
	return {
		[WIDTHS_ENV]: selection.widths.join(","),
		[EXCLUDE_ENV]: selection.exclude.join(","),
		[SHOTS_ENV]: selection.shots ?? "",
		[FULL_ENV]: selection.full ? "1" : "",
		[OPEN_ENV]: selection.open ?? "",
		...(selection.search === null ? {} : { [SEARCH_ENV]: selection.search }),
	};
}
