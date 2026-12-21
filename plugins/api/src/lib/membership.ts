import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";

/** The membership of a set of rows: a digest of their ids, whatever their order, that names the set without listing it. A window read answers with the membership of every row its filter matches, a query selection carries the one it was reviewed against, and `chosen` acts only while the rows the query matches still have it. */
export function membership(ids: Iterable<string>): string {
	const sorted = [...new Set(ids)].sort();
	return bytesToHex(sha256(utf8ToBytes(JSON.stringify(sorted))));
}
