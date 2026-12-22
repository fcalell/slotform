import { membership } from "@slotform/api/lib/membership";
import { isPlain } from "./answers.ts";

function emptied(value: unknown, none: string): unknown {
	if (Array.isArray(value)) return [];
	if (!isPlain(value)) return value;
	if (Array.isArray(value.data) && "nextCursor" in value)
		return { ...value, data: [], nextCursor: null };
	if (Array.isArray(value.data) && "total" in value && "offset" in value)
		return { ...value, data: [], total: 0, membership: none };
	const schema = value.type === "object" && isPlain(value.properties);
	return Object.fromEntries(
		Object.entries(value).map(([key, item]) => [
			key,
			schema && key === "properties" ? {} : emptied(item, none),
		]),
	);
}

/** The empty state of an answer: lists emptied, a page's rows, total and membership gone, every other value kept. */
export async function emptyOf(value: unknown): Promise<unknown> {
	return emptied(value, await membership([]));
}
