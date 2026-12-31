import { spawnSync } from "node:child_process";
import { D1_PLACEHOLDER_ID } from "../../types.ts";

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

type D1CreateResult =
	| { ok: true; id: string; name: string; existed: boolean }
	| { ok: false; error: string };

function wrangler(args: string[], env: NodeJS.ProcessEnv) {
	const result = spawnSync("npx", ["wrangler", ...args], {
		stdio: "pipe",
		env,
	});
	return {
		ok: result.status === 0,
		stdout: result.stdout?.toString().trim() ?? "",
		stderr: result.stderr?.toString().trim() ?? "",
	};
}

function listed(
	name: string,
	env: NodeJS.ProcessEnv,
): { id: string } | null | { error: string } {
	const list = wrangler(["d1", "list", "--json"], env);
	if (!list.ok) return { error: list.stderr || "wrangler d1 list failed." };
	let rows: unknown;
	try {
		rows = JSON.parse(list.stdout);
	} catch {
		return { error: "wrangler d1 list --json printed no JSON." };
	}
	if (!Array.isArray(rows))
		return { error: "wrangler d1 list --json printed no list." };
	const row = rows.find(
		(entry): entry is { uuid: string; name: string } =>
			typeof entry === "object" &&
			entry !== null &&
			entry.name === name &&
			typeof entry.uuid === "string",
	);
	return row ? { id: row.uuid } : null;
}

export function createD1Database(
	name: string,
	env: NodeJS.ProcessEnv,
): D1CreateResult {
	if (!wrangler(["whoami"], env).ok) {
		return {
			ok: false,
			error: "Not authenticated with Cloudflare. Run `wrangler login` first.",
		};
	}
	const before = listed(name, env);
	if (before && "error" in before) return { ok: false, error: before.error };
	if (before) return { ok: true, id: before.id, name, existed: true };
	const created = wrangler(["d1", "create", name], env);
	const after = listed(name, env);
	if (after && "error" in after) {
		return {
			ok: false,
			error: `${created.ok ? "Created" : "Creating"} ${name}, then could not read it back: ${after.error} Run \`slotform db create\` again; it finds the database by name before creating one.`,
		};
	}
	if (after) return { ok: true, id: after.id, name, existed: false };
	return {
		ok: false,
		error:
			created.stderr ||
			`wrangler d1 create ${name} left no database named ${name}.`,
	};
}

export function assertDeployableDatabaseId(
	databaseId: string | undefined,
): void {
	if (!databaseId || databaseId === D1_PLACEHOLDER_ID) {
		throw new Error(
			`db: \`databaseId\` is still the placeholder (${D1_PLACEHOLDER_ID}). ` +
				"Create a database with `slotform db create` (or `wrangler d1 create <name>`) " +
				"and set its id as `databaseId` in slotform.config.ts before deploying.",
		);
	}
	if (!new RegExp(`^${UUID.source}$`, "i").test(databaseId)) {
		throw new Error(
			`db: \`databaseId\` ("${databaseId}") is not a valid D1 database id. ` +
				"Use the `database_id` UUID from `wrangler d1 create`, not the database name.",
		);
	}
}
