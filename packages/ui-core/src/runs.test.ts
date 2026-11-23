import assert from "node:assert/strict";
import { test } from "node:test";
import { factParts, flowRuns, META_TAIL, partRuns, partText } from "./runs.ts";

test("partRuns draws a quoted run in typographic quotes, whole", () => {
	const quoted = "x".repeat(120);
	assert.deepEqual(partRuns({ quoted }), [`“${quoted}”`]);
	assert.equal(partText([{ quoted }, " ok"]), `“${quoted}” ok`);
});

test("factParts drops an empty part", () => {
	assert.deepEqual(factParts(["a", "", { code: "" }, { strong: "" }, "b"]), [
		["a"],
		["b"],
	]);
});

test("flowRuns binds the dot to the word before it", () => {
	assert.deepEqual(flowRuns([["a"], ["b", { code: "c" }]]), [
		"a",
		META_TAIL,
		"b",
		{ code: "c" },
	]);
	// A no-break space before the dot and a breaking one after, so a line breaks after the dot, never before it.
	assert.equal(META_TAIL, "\u00a0\u00b7 ");
});
