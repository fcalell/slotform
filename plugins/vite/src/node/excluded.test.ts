import assert from "node:assert/strict";
import {
	mkdirSync,
	mkdtempSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { excludedImports, importsOf } from "./excluded.ts";

function write(root: string, path: string, content: string): void {
	const file = join(root, path);
	mkdirSync(join(file, ".."), { recursive: true });
	writeFileSync(file, content);
}

const roots: string[] = [];

after(() => {
	for (const root of roots) rmSync(root, { recursive: true, force: true });
});

function app(): string {
	const root = mkdtempSync(join(tmpdir(), "excluded-"));
	roots.push(root);
	const pkg = "node_modules/@acme/web";
	write(
		root,
		`${pkg}/package.json`,
		JSON.stringify({
			name: "@acme/web",
			exports: {
				"./view": "./src/view.tsx",
				"./client": { default: "./dist/client.js" },
				"./server": { default: "./dist/server.js" },
			},
		}),
	);
	write(
		root,
		`${pkg}/src/view.tsx`,
		[
			'import { client } from "@acme/web/client";',
			'import { state } from "./state.ts";',
			'import type { Only } from "types-only";',
			'import "virtual:acme-schema";',
			'import { readFile } from "node:fs";',
			'import react from "react";',
			'import { missing } from "not-installed";',
			'// import { comment } from "in-a-comment";',
		].join("\n"),
	);
	write(root, `${pkg}/src/state.ts`, 'export { z } from "zod";\n');
	write(
		root,
		`${pkg}/dist/client.js`,
		'import { fetcher } from "@orpc/client/fetch";\nimport "./helper.js";\n',
	);
	write(
		root,
		`${pkg}/dist/helper.js`,
		'export const load = () => import("@casl/ability");\n',
	);
	write(root, `${pkg}/dist/server.js`, 'import { Hono } from "hono";\n');
	for (const name of ["zod", "@orpc/client", "@casl/ability", "react", "hono"])
		write(root, `${pkg}/node_modules/${name}/package.json`, "{}");
	write(root, "node_modules/types-only/package.json", "{}");
	return root;
}

test("a file's imports are its static and dynamic specifiers, not comments", () => {
	assert.deepEqual(
		importsOf(
			'import a from "a";\nexport * from "b";\nconst c = import("c");\nimport "d";\n// import e from "e";\n/* import f from "f" */',
		),
		["a", "b", "c", "d"],
	);
});

test("a type-only import is no import", () => {
	assert.deepEqual(
		importsOf('import type { A } from "a";\nexport type { B } from "b";'),
		[],
	);
});

test("an excluded package's raw source is followed to the bare imports it reaches", () => {
	const root = app();
	assert.deepEqual(excludedImports(["@acme/web"], root, new Set(["react"])), [
		"@acme/web > @casl/ability",
		"@acme/web > @orpc/client/fetch",
		"@acme/web > zod",
	]);
});

test("a package that is not installed adds nothing", () => {
	assert.deepEqual(excludedImports(["@acme/none"], app()), []);
});

test("an excluded subpath names its own package's other subpaths as they are, not their imports", () => {
	assert.deepEqual(
		excludedImports(["@acme/web/view"], app(), new Set(["react"])),
		["@acme/web > zod", "@acme/web/client"],
	);
});

test("an excluded subpath is followed, never included", () => {
	assert.deepEqual(
		excludedImports(
			["@acme/web/view", "@acme/web/client"],
			app(),
			new Set(["react"]),
		),
		[
			"@acme/web > @casl/ability",
			"@acme/web > @orpc/client/fetch",
			"@acme/web > zod",
		],
	);
});

// A workspace package at `packages/<dir>`, outside every `node_modules`, with
// its files and the third-party packages it has installed.
function workspacePackage(
	root: string,
	name: string,
	exports: Record<string, string>,
	files: Record<string, string>,
	installed: readonly string[] = [],
): string {
	const dir = join(root, "packages", name.split("/").at(-1) ?? name);
	write(dir, "package.json", JSON.stringify({ name, exports }));
	for (const [path, content] of Object.entries(files))
		write(dir, path, content);
	for (const dep of installed)
		write(dir, `node_modules/${dep}/package.json`, "{}");
	return dir;
}

// Links `target` as `node_modules/<name>` under `from`, as a workspace install does.
function link(from: string, name: string, target: string): void {
	const at = join(from, "node_modules", name);
	mkdirSync(join(at, ".."), { recursive: true });
	symlinkSync(target, at);
}

const WEB = "node_modules/@acme/web";

function webImporting(root: string, source: string): void {
	write(root, `${WEB}/src/port.tsx`, source);
	write(
		root,
		`${WEB}/package.json`,
		JSON.stringify({
			name: "@acme/web",
			exports: { "./port": "./src/port.tsx" },
		}),
	);
}

function core(root: string): string {
	return workspacePackage(
		root,
		"@acme/core",
		{ "./port": "./dist/port.js" },
		{ "dist/port.js": 'import { h } from "hono";\n' },
		["hono"],
	);
}

test("a linked package is followed into, never included, so the app's raw imports of it stay one copy", () => {
	const root = app();
	link(join(root, WEB), "@acme/core", core(root));
	webImporting(root, 'import { port } from "@acme/core/port";\n');
	assert.deepEqual(excludedImports(["@acme/web/port"], root), [
		"@acme/web > @acme/core > hono",
	]);
});

test("a linked entry's own subpaths are followed into, never included", () => {
	const root = app();
	const dir = workspacePackage(
		root,
		"@acme/app",
		{ "./view": "./src/view.tsx", "./data": "./dist/data.js" },
		{
			"src/view.tsx": 'import { data } from "@acme/app/data";\n',
			"dist/data.js": 'import { h } from "hono";\n',
		},
		["hono"],
	);
	link(root, "@acme/app", dir);
	assert.deepEqual(excludedImports(["@acme/app/view"], root), [
		"@acme/app > hono",
	]);
});

test("a cycle between linked packages ends, each import included once", () => {
	const root = app();
	const a = workspacePackage(
		root,
		"@acme/a",
		{ "./view": "./src/view.tsx", "./y": "./dist/y.js" },
		{
			"src/view.tsx": 'import { x } from "@acme/b/x";\n',
			"dist/y.js": 'import { z } from "zod";\nimport { x } from "@acme/b/x";\n',
		},
		["zod"],
	);
	const b = workspacePackage(
		root,
		"@acme/b",
		{ "./x": "./dist/x.js" },
		{ "dist/x.js": 'import { y } from "@acme/a/y";\nimport "hono";\n' },
		["hono"],
	);
	link(root, "@acme/a", a);
	link(a, "@acme/b", b);
	link(b, "@acme/a", a);
	assert.deepEqual(excludedImports(["@acme/a/view"], root), [
		"@acme/a > @acme/b > hono",
		"@acme/a > zod",
	]);
});

test("a file two chains reach is walked through each", () => {
	const root = app();
	const coreDir = core(root);
	const other = workspacePackage(
		root,
		"@acme/other",
		{ "./x": "./dist/x.js" },
		{ "dist/x.js": 'import { port } from "@acme/core/port";\n' },
	);
	link(join(root, WEB), "@acme/core", coreDir);
	link(join(root, WEB), "@acme/other", other);
	link(other, "@acme/core", coreDir);
	webImporting(
		root,
		'import { port } from "@acme/core/port";\nimport { x } from "@acme/other/x";\n',
	);
	assert.deepEqual(excludedImports(["@acme/web/port"], root), [
		"@acme/web > @acme/core > hono",
		"@acme/web > @acme/other > @acme/core > hono",
	]);
});
