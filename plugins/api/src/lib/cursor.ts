import { refuse } from "../operation.ts";
import { DEFAULT_LIMIT, LIMIT_CEILING } from "./limits.ts";

export { DEFAULT_LIMIT, LIMIT_CEILING } from "./limits.ts";

/** The direction of a requested sort. */
export type Direction = "asc" | "desc";

/** The `sort` a procedure declaring `sort: [...keys]` takes: a key of the procedure's `sorts` (else a column key of the table) and the way round. */
export interface SortInput<K extends string = string> {
	column: K;
	direction: Direction;
}

function toBase64(text: string): string {
	let binary = "";
	for (const byte of new TextEncoder().encode(text)) {
		binary += String.fromCharCode(byte);
	}
	return btoa(binary);
}

function fromBase64(encoded: string): string {
	const binary = atob(encoded);
	return new TextDecoder("utf-8", { fatal: true }).decode(
		Uint8Array.from(binary, (char) => char.charCodeAt(0)),
	);
}

/** A cursor for the row after which the next page continues: that row's id alone, so no order value the caller may not read leaves the server. */
export function encodeCursor(id: string): string {
	return toBase64(JSON.stringify([id]));
}

/** The id of the row a cursor continues after; a malformed cursor refuses as `invalid`. */
export function decodeCursor(cursor: string): string {
	const malformed = () => refuse("Invalid cursor", { reason: "invalid" });
	let parsed: unknown;
	try {
		parsed = JSON.parse(fromBase64(cursor));
	} catch {
		throw malformed();
	}
	if (!Array.isArray(parsed) || parsed.length !== 1) throw malformed();
	const [id] = parsed as [unknown];
	if (typeof id !== "string" || !id) throw malformed();
	return id;
}

/** A limit within 1 and `LIMIT_CEILING` (the procedure's own `maxLimit` already bounded what it took), defaulting to `DEFAULT_LIMIT`. */
export function clampLimit(limit: number | undefined): number {
	return Math.max(1, Math.min(limit ?? DEFAULT_LIMIT, LIMIT_CEILING));
}

/** A page and the cursor to continue it, null at the end. */
export interface PaginatedResult<T> {
	data: T[];
	nextCursor: string | null;
}
