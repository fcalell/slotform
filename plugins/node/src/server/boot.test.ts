import assert from "node:assert/strict";
import { test } from "node:test";
import { startNodeServer } from "./start-node-server.ts";

const quiet = { info() {}, error() {} };

async function booted(env: NodeJS.ProcessEnv): Promise<NodeJS.ProcessEnv[]> {
	const ran: NodeJS.ProcessEnv[] = [];
	const server = await startNodeServer({
		port: 0,
		host: "127.0.0.1",
		env,
		log: quiet,
		modules: { worker: null, services: [] },
		workerPaths: [],
		boot: [(given) => void ran.push(given)],
	});
	await server.stop();
	return ran;
}

test("the boot tasks run with the server's env", async () => {
	const env = { DB_FILE: "app.sqlite" };
	assert.deepEqual(await booted(env), [env]);
});

test("under slotform dev no boot task runs", async () => {
	assert.deepEqual(await booted({ SLOTFORM_DEV: "1" }), []);
});
