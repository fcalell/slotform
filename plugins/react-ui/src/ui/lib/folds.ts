import { useCallback, useSyncExternalStore } from "react";
import { saveChoice, savedChoice, subscribeSaved } from "./saved.ts";

const KEY = "slotform:places:open";

let last: { raw: string | null; open: Readonly<Record<string, boolean>> } = {
	raw: null,
	open: {},
};

function read(): Readonly<Record<string, boolean>> {
	const raw = savedChoice(KEY);
	if (raw !== last.raw) last = { raw, open: parse(raw) };
	return last.open;
}

function parse(raw: string | null): Readonly<Record<string, boolean>> {
	try {
		const parsed: unknown = JSON.parse(raw ?? "{}");
		if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
			return Object.fromEntries(
				Object.entries(parsed).filter(
					(entry): entry is [string, boolean] => typeof entry[1] === "boolean",
				),
			);
		}
	} catch {}
	return {};
}

function write(key: string, open: boolean): void {
	saveChoice(KEY, JSON.stringify({ ...read(), [key]: open }));
}

const NONE: Readonly<Record<string, boolean>> = {};

/** The branches and groups the viewer opened or folded (by route, or by a key no route takes) and the act that records a choice. Outside the package's exports. */
export function useFolds(): {
	chosen: Readonly<Record<string, boolean>>;
	choose: (key: string, open: boolean) => void;
} {
	const chosen = useSyncExternalStore(subscribeSaved, read, () => NONE);
	const choose = useCallback(
		(key: string, open: boolean) => write(key, open),
		[],
	);
	return { chosen, choose };
}

const COLUMN = "column";

/** Whether the sidebar stands on the desktop (shown until the viewer hides it) and the act that records the choice. Outside the package's exports. */
export function useDocked(): [
	docked: boolean,
	dock: (docked: boolean) => void,
] {
	const { chosen, choose } = useFolds();
	return [chosen[COLUMN] ?? true, (docked) => choose(COLUMN, docked)];
}
