const HEX = Array.from({ length: 256 }, (_, byte) =>
	byte.toString(16).padStart(2, "0"),
);

/** The membership of a set of rows: a digest of their ids, whatever their order, that names the set without listing it. A window read answers with the membership of every row its filter matches, a query selection carries the one it was reviewed against, and `chosen` acts only while the rows the query matches still have it. */
export async function membership(ids: Iterable<string>): Promise<string> {
	const sorted = [...new Set(ids)].sort();
	const digest = await crypto.subtle.digest(
		"SHA-256",
		new TextEncoder().encode(JSON.stringify(sorted)),
	);
	return Array.from(new Uint8Array(digest), (byte) => HEX[byte]).join("");
}
