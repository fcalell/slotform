import assert from "node:assert/strict";
import { test } from "node:test";
import type { BootEntry } from "../types.ts";
import { aggregateServer } from "./codegen.ts";

const payload = {
	port: 8788,
	host: null,
	origins: [],
	listeners: {},
	bounds: { body: 1, frame: 1 },
	hasWorker: true,
	workerPaths: ["/rpc"],
	staticRoot: "dist/client",
	clientHeaders: {},
	hasConsumerServices: false,
	services: [],
	boot: [],
	bundle: false,
};

const migrate: BootEntry = {
	name: "migrate",
	imports: [{ source: "migrator", named: ["migrate"] }],
	boot: (copied) => ({
		kind: "call",
		callee: { kind: "identifier", name: "migrate" },
		args: [copied("migrations")],
	}),
	copy: [{ from: "./src/migrations", to: "migrations" }],
};

test("the bundle entry finds the client and its boot files beside itself", () => {
	const source = aggregateServer({ ...payload, boot: [migrate], bundle: true });
	assert.match(source, /staticDir:\s*new URL\(["']\.\.\/client["']/);
	assert.match(
		source,
		/boot:\s*\[\s*migrate\(new URL\(["']\.\/migrations["'], import\.meta\.url\)\)/,
	);
	assert.match(source, /import \{ migrate \} from ["']migrator["']/);
});

test("the source entry runs the same boot tasks on the app's own files", () => {
	const source = aggregateServer({ ...payload, boot: [migrate] });
	assert.match(source, /workerModule:/);
	assert.match(
		source,
		/boot:\s*\[\s*migrate\(new URL\(["']\.\.\/src\/migrations["'], import\.meta\.url\)\)/,
	);
	assert.match(source, /import \{ migrate \} from ["']migrator["']/);
});

test("a boot task naming a file its entry does not copy is refused", () => {
	assert.throws(
		() => aggregateServer({ ...payload, boot: [{ ...migrate, copy: [] }] }),
		/boot entry "migrate" boots with "migrations", which it does not copy/,
	);
});

test("a served entry loads the run's own worker module", () => {
	assert.match(
		aggregateServer({ ...payload, workerFile: "./serve-x.worker.ts" }),
		/serve-x\.worker\.ts/,
	);
});
