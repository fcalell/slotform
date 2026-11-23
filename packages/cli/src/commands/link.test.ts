import assert from "node:assert/strict";
import {
	chmodSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	realpathSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative } from "node:path";
import { test } from "node:test";
import { SlotformError } from "../lib/errors.ts";
import { VITE_CACHE_DIR } from "../lib/generated-dir.ts";
import { assertUnlinked, linkBackup } from "../lib/install.ts";
import { link, linkedInstall, STORYBOOK_CACHE_DIR, unlink } from "./link.ts";

// A directory holding `files` (path to content), a built Slotform checkout
// beside it, and an env whose `pnpm` lists each directory of `files` holding a
// `package.json` as a project, and rewrites the lockfile on every install but a
// frozen one, as pnpm does.
function sandbox(files: Record<string, string>) {
	const dir = realpathSync(mkdtempSync(join(tmpdir(), "slotform-link-")));
	const root = join(dir, "root");
	const write = (path: string, content: string) => {
		mkdirSync(dirname(path), { recursive: true });
		writeFileSync(path, content);
	};
	for (const [path, content] of Object.entries(files)) {
		write(join(root, path), content);
	}
	write(join(dir, "slotform/packages/cli/package.json"), "{}\n");
	write(join(dir, "slotform/plugins/api/package.json"), "{}\n");
	const projects = Object.keys(files)
		.filter((path) => basename(path) === "package.json")
		.map((path) => ({ path: join(root, dirname(path)) }));
	write(join(dir, "bin/projects.json"), JSON.stringify(projects));
	write(
		join(dir, "bin/pnpm"),
		`#!/bin/sh\ncase "$*" in "ls --recursive --depth -1 --json") cat "${join(dir, "bin/projects.json")}" ;; *--frozen-lockfile*) ;; *) echo relocked >> pnpm-lock.yaml ;; esac\n`,
	);
	chmodSync(join(dir, "bin/pnpm"), 0o755);
	return {
		root,
		checkout: join(dir, "slotform"),
		env: { ...process.env, PATH: `${join(dir, "bin")}:${process.env.PATH}` },
		[Symbol.dispose]: () => rmSync(dir, { recursive: true, force: true }),
	};
}

// Every file under `root` by its path relative to it.
function snapshot(root: string): Record<string, string> {
	return Object.fromEntries(
		readdirSync(root, { recursive: true, withFileTypes: true })
			.filter((entry) => entry.isFile())
			.map((entry) => {
				const path = join(entry.parentPath, entry.name);
				return [relative(root, path), readFileSync(path, "utf8")];
			}),
	);
}

const monorepo = {
	"package.json": '{ "name": "root" }\n',
	"pnpm-workspace.yaml": "packages:\n  - apps/*\n",
	"pnpm-lock.yaml": "lockfileVersion: '9.0'\n",
	"apps/hub/package.json":
		'{ "name": "hub", "dependencies": { "@slotform/cli": "^0.1.0" } }\n',
	"apps/phone/package.json":
		'{ "name": "phone", "dependencies": { "@slotform/api": "^0.1.0" } }\n',
	"apps/docs/package.json": '{ "name": "docs" }\n',
};

test("linking either app of a monorepo links both, and unlinking the other restores every file", () => {
	for (const [from, back] of [
		["hub", "phone"],
		["phone", "hub"],
	] as const) {
		using box = sandbox(monorepo);
		const before = snapshot(box.root);
		link(join(box.root, "apps", from), box.checkout, box.env);
		for (const app of ["hub", "phone"]) {
			assert.match(
				readFileSync(join(box.root, "apps", app, "package.json"), "utf8"),
				/"file:\.\.\/\.\.\/\.\.\/slotform\//,
			);
		}
		assert.equal(
			readFileSync(join(box.root, "apps/docs/package.json"), "utf8"),
			monorepo["apps/docs/package.json"],
		);
		assert.match(
			readFileSync(join(box.root, "pnpm-workspace.yaml"), "utf8"),
			/"@slotform\/api": file:\.\.\/slotform\/plugins\/api/,
		);
		// The root's lockfile is linked, so every project of it is.
		for (const app of ["hub", "phone", "docs"]) {
			assert.throws(() => assertUnlinked(join(box.root, "apps", app)));
		}
		unlink(join(box.root, "apps", back), box.env);
		assert.deepEqual(snapshot(box.root), before);
	}
});

test("link and unlink remove each app's optimizer caches", () => {
	using box = sandbox(monorepo);
	const caches = ["hub", "phone"].flatMap((app) =>
		[`.slotform/${VITE_CACHE_DIR}`, STORYBOOK_CACHE_DIR].map((cache) =>
			join(box.root, "apps", app, cache),
		),
	);
	for (const run of [
		() => link(join(box.root, "apps/hub"), box.checkout, box.env),
		() => unlink(join(box.root, "apps/hub"), box.env),
	]) {
		for (const cache of caches) {
			mkdirSync(cache, { recursive: true });
			writeFileSync(join(cache, "deps.json"), "{}");
		}
		run();
		for (const cache of caches) assert.equal(existsSync(cache), false);
	}
});

test("a single-app project keeps its backup under the app", () => {
	using box = sandbox({
		"package.json":
			'{ "name": "app", "dependencies": { "@slotform/api": "^0.1.0" } }\n',
		"pnpm-workspace.yaml": "allowBuilds:\n  esbuild: true\n",
		"pnpm-lock.yaml": "lockfileVersion: '9.0'\n",
	});
	const before = snapshot(box.root);
	link(box.root, box.checkout, box.env);
	assert.deepEqual(Object.keys(snapshot(linkBackup(box.root))).sort(), [
		"package.json",
		"pnpm-lock.yaml",
		"pnpm-workspace.yaml",
	]);
	unlink(box.root, box.env);
	assert.deepEqual(snapshot(box.root), before);
});

test("linking again keeps the first backup", () => {
	using box = sandbox(monorepo);
	const before = snapshot(box.root);
	link(join(box.root, "apps/hub"), box.checkout, box.env);
	const backup = snapshot(linkBackup(box.root));
	link(join(box.root, "apps/phone"), box.checkout, box.env);
	assert.deepEqual(snapshot(linkBackup(box.root)), backup);
	unlink(join(box.root, "apps/hub"), box.env);
	assert.deepEqual(snapshot(box.root), before);
});

test("a backup an earlier link kept under an app stops link and unlink", () => {
	using box = sandbox(monorepo);
	const kept = linkBackup(join(box.root, "apps/phone"));
	mkdirSync(kept, { recursive: true });
	const before = snapshot(box.root);
	for (const run of [
		() => link(join(box.root, "apps/hub"), box.checkout, box.env),
		() => unlink(join(box.root, "apps/hub"), box.env),
	]) {
		assert.throws(
			run,
			(error) =>
				error instanceof SlotformError && error.message.startsWith(kept),
		);
	}
	assert.deepEqual(snapshot(box.root), before);
});

test("linking takes each named Slotform package from the checkout, injected, and overrides the closure", () => {
	const { manifest, overrides } = linkedInstall(
		{
			name: "app",
			dependencies: { "@slotform/vite": "^0.1.0", react: "^19.3.0" },
			devDependencies: { "@slotform/cli": "^0.1.0" },
			dependenciesMeta: { react: { injected: false } },
		},
		{ fromApp: "../../slotform", fromRoot: "../slotform" },
	);
	assert.deepEqual(manifest, {
		name: "app",
		dependencies: {
			"@slotform/vite": "file:../../slotform/plugins/vite",
			react: "^19.3.0",
		},
		devDependencies: { "@slotform/cli": "file:../../slotform/packages/cli" },
		dependenciesMeta: {
			react: { injected: false },
			"@slotform/vite": { injected: true },
			"@slotform/cli": { injected: true },
		},
	});
	assert.deepEqual(overrides, {
		"@slotform/cli": "file:../slotform/packages/cli",
		"@slotform/api": "file:../slotform/plugins/api",
		"@slotform/vite": "file:../slotform/plugins/vite",
	});
});

test("linking a linked manifest again changes nothing", () => {
	const checkout = { fromApp: "../slotform", fromRoot: "../slotform" };
	const once = linkedInstall(
		{ dependencies: { "@slotform/db": "^0.1.0" } },
		checkout,
	);
	assert.deepEqual(linkedInstall(once.manifest, checkout), once);
});

test("a build refuses a linked app", () => {
	const dir = mkdtempSync(join(tmpdir(), "slotform-link-"));
	try {
		assertUnlinked(dir);
		mkdirSync(linkBackup(dir), { recursive: true });
		assert.throws(
			() => assertUnlinked(dir),
			(error) =>
				error instanceof SlotformError && /slotform unlink/.test(error.message),
		);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
