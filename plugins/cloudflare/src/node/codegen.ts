import { isAbsolute, posix } from "node:path";
import type { ContributionCtx } from "@slotform/cli";
import { GENERATED_DIR } from "@slotform/cli";
import {
	renderToml,
	type TomlDocument,
	type TomlValue,
} from "@slotform/cli/ast";
import { parse as parseToml } from "smol-toml";
import { z } from "zod";
import type { CodegenWranglerPayload, WranglerBindingSpec } from "../types.ts";

const FRAMEWORK_MANAGED = new Set<string>([
	"d1_databases",
	"kv_namespaces",
	"analytics_engine_datasets",
	"unsafe",
	"compatibility_flags",
	"assets",
]);

const CONSUMER_MERGED_LISTS = new Set<string>([
	"routes",
	"r2_buckets",
	"queues",
]);

const GENERATED_MAIN_VALUES = new Set([
	"worker.ts",
	"./worker.ts",
	`${GENERATED_DIR}/worker.ts`,
	`./${GENERATED_DIR}/worker.ts`,
]);

const COMPATIBILITY_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const DEV_FLAG = "SLOTFORM_DEV";

export function sanitizeWranglerName(name: string): string {
	const slug = name
		.toLowerCase()
		.replace(/[^a-z0-9-]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.replace(/-{2,}/g, "-");
	return slug || "slotform-app";
}

export function aggregateWrangler(opts: {
	consumerWrangler: string | null;
	payload: CodegenWranglerPayload;
	name?: string;
	log: Pick<ContributionCtx["log"], "warn">;
}): string {
	if (!COMPATIBILITY_DATE_RE.test(opts.payload.compatibilityDate)) {
		throw new Error(
			`Invalid compatibility_date "${opts.payload.compatibilityDate}": must be YYYY-MM-DD.`,
		);
	}

	const consumerParsed = parseConsumerWrangler(opts.consumerWrangler);
	rejectFrameworkManagedSections(consumerParsed);
	const consumerR2 = extractConsumerR2(consumerParsed);
	const consumerRoutes = extractConsumerRoutes(consumerParsed);
	if (opts.payload.customDomain !== undefined) {
		if (consumerParsed.route !== undefined)
			throw new Error(
				"Use [[routes]] instead of route in wrangler.toml to add routes alongside the app domain.",
			);
		const domain = z.hostname().parse(opts.payload.customDomain);
		consumerRoutes.push({ pattern: domain, custom_domain: true });
	}
	const consumerQueues = extractConsumerQueues(consumerParsed);
	assertTriggersMatchHandler(
		consumerParsed,
		opts.payload.worker?.scheduled === true,
	);
	assertQueueConsumersMatchHandler(
		consumerQueues,
		opts.payload.worker?.queue === true,
	);

	assertNoNamespaceCollisions(
		opts.payload,
		consumerR2.map((e) => String(e.binding)),
		consumerQueues.producers.map((e) => String(e.binding)),
	);
	assertNoConsumerQueueCollisions(opts.payload, consumerQueues);

	const root: Record<string, TomlValue> = {};
	const arrayTables: Array<{
		path: string[];
		entries: Record<string, TomlValue>;
	}> = [];

	for (const [k, v] of Object.entries(consumerParsed)) {
		if (FRAMEWORK_MANAGED.has(k)) continue;
		if (CONSUMER_MERGED_LISTS.has(k)) continue;
		root[k] = v;
	}

	const fallbackName = sanitizeWranglerName(opts.name ?? "slotform-app");
	if (root.name === undefined) {
		root.name = fallbackName;
	} else if (typeof root.name !== "string") {
		throw new Error(
			`Invalid wrangler.toml: \`name\` must be a string (got ${typeof root.name}).`,
		);
	}
	if (root.compatibility_date === undefined) {
		root.compatibility_date = opts.payload.compatibilityDate;
	} else if (typeof root.compatibility_date !== "string") {
		throw new Error(
			`Invalid wrangler.toml: \`compatibility_date\` must be a string (got ${typeof root.compatibility_date}).`,
		);
	} else if (!COMPATIBILITY_DATE_RE.test(root.compatibility_date)) {
		throw new Error(
			`Invalid wrangler.toml: \`compatibility_date\` must be YYYY-MM-DD (got "${root.compatibility_date}").`,
		);
	}
	if (root.main === undefined) {
		if (opts.payload.worker !== null) root.main = "worker.ts";
		else if (opts.payload.client === null && !opts.payload.serve) {
			throw new Error(
				"Cloudflare has nothing to serve: configure api() without `server` for a worker (a client of another app's server owns none), vite() for a client, or set `main` in wrangler.toml.",
			);
		}
	} else if (
		opts.payload.worker !== null &&
		typeof root.main === "string" &&
		!GENERATED_MAIN_VALUES.has(root.main)
	) {
		opts.log.warn(
			`Custom \`main\` detected in wrangler.toml (${root.main}); Slotform will not override it. Ensure it re-exports from ${GENERATED_DIR}/worker.ts, or remove the line to let Slotform manage it.`,
		);
	}
	if (opts.payload.serve) root.main = opts.payload.serve.main;

	if (opts.payload.compatibilityFlags.length > 0) {
		root.compatibility_flags = [
			...new Set(opts.payload.compatibilityFlags),
		].sort();
	}

	const assetsDir = assetsDirectory(opts.payload);
	if (assetsDir !== null) {
		const runWorkerFirst = [
			...new Set(
				[
					...opts.payload.routePrefixes,
					...(opts.payload.serve ? ["/fixture"] : []),
				].flatMap((prefix) => [prefix, `${prefix}/*`]),
			),
		].sort();
		root.assets = {
			directory: assetsDir,
			...(opts.payload.client?.routing === "static"
				? {
						html_handling: "force-trailing-slash",
						not_found_handling: "404-page",
					}
				: { not_found_handling: "single-page-application" }),
			...(runWorkerFirst.length > 0 && { run_worker_first: runWorkerFirst }),
		};
	}

	appendBindingsToTables(opts.payload.bindings, arrayTables, String(root.name));

	for (const entry of consumerR2) {
		arrayTables.push({ path: ["r2_buckets"], entries: entry });
	}

	for (const entry of consumerQueues.producers) {
		arrayTables.push({ path: ["queues", "producers"], entries: entry });
	}
	for (const entry of consumerQueues.consumers) {
		arrayTables.push({ path: ["queues", "consumers"], entries: entry });
	}

	const routePatterns = new Set<string>();
	for (const entry of consumerRoutes) {
		const pattern = String(entry.pattern);
		if (routePatterns.has(pattern)) {
			throw new Error(
				`Duplicate wrangler route pattern "${pattern}" in wrangler.toml. Remove one.`,
			);
		}
		routePatterns.add(pattern);
		arrayTables.push({ path: ["routes"], entries: entry });
	}

	overlayVars(root, opts.payload, "vars");
	overlayEnvironments(root, arrayTables, opts.payload, String(root.name));
	overlaySecrets(root, opts.payload);

	const doc: TomlDocument = { root, arrayTables };
	return renderToml(doc);
}

function assetsDirectory(payload: CodegenWranglerPayload): string | null {
	if (payload.serve) return payload.serve.clientDir;
	if (payload.client === null) return null;
	return posix.join("..", posix.normalize(payload.client.directory));
}

function parseConsumerWrangler(
	source: string | null,
): Record<string, TomlValue> {
	if (!source) return {};
	try {
		return parseToml(source) as Record<string, TomlValue>;
	} catch (err) {
		const msg = err instanceof Error ? err.message : String(err);
		throw new Error(`Failed to parse consumer wrangler.toml: ${msg}`);
	}
}

function rejectFrameworkManagedSections(
	parsed: Record<string, TomlValue>,
): void {
	const offenders: string[] = [];
	for (const key of FRAMEWORK_MANAGED) {
		if (parsed[key] !== undefined) {
			if (key === "unsafe") {
				const u = parsed.unsafe;
				if (
					typeof u === "object" &&
					u !== null &&
					!Array.isArray(u) &&
					Array.isArray(u.bindings)
				) {
					offenders.push("unsafe.bindings");
				}
				continue;
			}
			offenders.push(key);
		}
	}
	if (offenders.length === 0) return;
	throw new Error(
		`wrangler.toml contains framework-managed section(s): ${offenders
			.map((s) => `\`${s}\``)
			.join(
				", ",
			)}. Remove them: Slotform generates them from the plugins in slotform.config.ts (bindings from db/auth/..., \`[assets]\` from vite's client build).`,
	);
}

function extractConsumerR2(
	parsed: Record<string, TomlValue>,
): Array<Record<string, TomlValue>> {
	const raw = parsed.r2_buckets;
	if (raw === undefined) return [];
	if (!Array.isArray(raw)) {
		throw new Error(
			"Invalid wrangler.toml: `r2_buckets` must be an array of tables ([[r2_buckets]]).",
		);
	}
	return raw.map((e) => {
		if (typeof e !== "object" || e === null || Array.isArray(e)) {
			throw new Error(
				"Invalid [[r2_buckets]] entry in wrangler.toml: each entry must be a table.",
			);
		}
		for (const key of ["binding", "bucket_name"] as const) {
			if (typeof e[key] !== "string" || e[key].length === 0) {
				throw new Error(
					`Invalid [[r2_buckets]] entry in wrangler.toml: \`${key}\` is required and must be a non-empty string.`,
				);
			}
		}
		return e;
	});
}

function extractConsumerRoutes(
	parsed: Record<string, TomlValue>,
): Array<Record<string, TomlValue>> {
	const raw = parsed.routes;
	if (raw === undefined) return [];
	if (!Array.isArray(raw)) {
		throw new Error(
			"Invalid wrangler.toml: `routes` must be an array ([[routes]] tables or route-pattern strings).",
		);
	}
	return raw.map((e) => {
		if (typeof e === "string") {
			if (e.length === 0) {
				throw new Error(
					"Invalid routes entry in wrangler.toml: a route pattern must be non-empty.",
				);
			}
			return { pattern: e };
		}
		if (typeof e !== "object" || e === null || Array.isArray(e)) {
			throw new Error(
				"Invalid [[routes]] entry in wrangler.toml: each entry must be a table or a pattern string.",
			);
		}
		if (typeof e.pattern !== "string" || e.pattern.length === 0) {
			throw new Error(
				"Invalid [[routes]] entry in wrangler.toml: `pattern` is required and must be a non-empty string.",
			);
		}
		return e;
	});
}

type ConsumerQueues = {
	producers: Array<Record<string, TomlValue>>;
	consumers: Array<Record<string, TomlValue>>;
};

function extractConsumerQueues(
	parsed: Record<string, TomlValue>,
): ConsumerQueues {
	const raw = parsed.queues;
	const empty: ConsumerQueues = { producers: [], consumers: [] };
	if (raw === undefined) return empty;
	if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
		throw new Error(
			"Invalid wrangler.toml: `queues` must be a table holding [[queues.producers]] and [[queues.consumers]].",
		);
	}
	const { producers, consumers, ...rest } = raw;
	if (Object.keys(rest).length > 0) {
		throw new Error(
			`Invalid wrangler.toml: \`queues\` holds only producers and consumers (got ${Object.keys(rest).join(", ")}).`,
		);
	}
	const list = (
		value: TomlValue | undefined,
		section: string,
		required: string,
	): Array<Record<string, TomlValue>> => {
		if (value === undefined) return [];
		if (!Array.isArray(value)) {
			throw new Error(
				`Invalid wrangler.toml: \`queues.${section}\` must be an array of tables ([[queues.${section}]]).`,
			);
		}
		return value.map((e) => {
			if (typeof e !== "object" || e === null || Array.isArray(e)) {
				throw new Error(
					`Invalid [[queues.${section}]] entry in wrangler.toml: each entry must be a table.`,
				);
			}
			if (typeof e[required] !== "string" || e[required].length === 0) {
				throw new Error(
					`Invalid [[queues.${section}]] entry in wrangler.toml: \`${required}\` is required and must be a non-empty string.`,
				);
			}
			return e;
		});
	};
	return {
		producers: list(producers, "producers", "binding"),
		consumers: list(consumers, "consumers", "queue"),
	};
}

function assertTriggersMatchHandler(
	parsed: Record<string, TomlValue>,
	hasHandler: boolean,
	optional = false,
): void {
	const raw = parsed.triggers;
	let crons: TomlValue[] = [];
	if (raw !== undefined) {
		if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
			throw new Error("Invalid wrangler.toml: `triggers` must be a table.");
		}
		const value = raw.crons;
		if (value !== undefined) {
			if (!Array.isArray(value) || value.some((c) => typeof c !== "string")) {
				throw new Error(
					"Invalid wrangler.toml: `triggers.crons` must be an array of cron expression strings.",
				);
			}
			crons = value;
		}
	}
	if (crons.length > 0 && !hasHandler) {
		throw new Error(
			"wrangler.toml [triggers] crons needs src/worker/scheduled.ts: a cron needs src/worker/scheduled.ts (default-export defineScheduled(...)), or remove the crons.",
		);
	}
	if (crons.length === 0 && hasHandler && !optional) {
		throw new Error(
			"src/worker/scheduled.ts runs on no cron: add [triggers] crons to the root wrangler.toml, or remove the file.",
		);
	}
}

function assertQueueConsumersMatchHandler(
	queues: ConsumerQueues,
	hasHandler: boolean,
): void {
	if (queues.consumers.length > 0 && !hasHandler) {
		throw new Error(
			"wrangler.toml [[queues.consumers]]: a queue consumer needs src/worker/queue.ts (default-export defineQueue(...)), or remove the consumer.",
		);
	}
}

function assertNoConsumerQueueCollisions(
	payload: CodegenWranglerPayload,
	queues: ConsumerQueues,
): void {
	const own = new Set(
		payload.bindings.flatMap((b) =>
			b.kind === "queue" && b.consumer ? [b.queue] : [],
		),
	);
	const named = queues.consumers.map((c) => String(c.queue));
	const clash = named.filter((q, at) => own.has(q) || named.indexOf(q) !== at);
	if (clash.length > 0) {
		throw new Error(
			`Duplicate wrangler queue consumer(s): ${clash
				.map((q) => `"${q}"`)
				.join(
					", ",
				)} (in wrangler.toml, or in it and a plugin). A queue has one consumer: remove the other [[queues.consumers]] entry.`,
		);
	}
}

function overlayVars(
	root: Record<string, TomlValue>,
	payload: CodegenWranglerPayload,
	where: string,
): void {
	const raw = root.vars ?? {};
	if (typeof raw !== "object" || Array.isArray(raw)) {
		throw new Error("Invalid wrangler.toml: `vars` must be a table.");
	}
	if (DEV_FLAG in raw) {
		throw new Error(
			`wrangler.toml [${where}] sets ${DEV_FLAG}: it marks local dev, which \`slotform dev\` passes itself; a deployed Worker never has it.`,
		);
	}
	const varBindings = payload.bindings.filter(
		(b): b is Extract<WranglerBindingSpec, { kind: "var" }> => b.kind === "var",
	);
	const collisions = [
		...varBindings.map((v) => ({ key: v.name, framework: "var binding" })),
		...payload.secrets.map((s) => ({ key: s.name, framework: "secret" })),
	].filter((c) => c.key in raw);
	if (collisions.length > 0) {
		const lines = collisions.map(
			(c) => `  - "${c.key}" (consumer wrangler.toml [vars] vs ${c.framework})`,
		);
		throw new Error(
			`wrangler.toml [vars] collisions — each key must come from one source:\n${lines.join(
				"\n",
			)}\nRemove the consumer-side entry or rename the contributor.`,
		);
	}
	if (varBindings.length === 0) return;
	root.vars = {
		...raw,
		...Object.fromEntries(varBindings.map((v) => [v.name, v.value])),
	};
}

type NamespaceKind =
	| "d1 binding"
	| "kv namespace"
	| "r2 bucket"
	| "r2 bucket (consumer wrangler.toml)"
	| "queue producer"
	| "queue producer (consumer wrangler.toml)"
	| "analytics_engine dataset"
	| "rate_limiter binding"
	| "var"
	| "secret";

interface NamespaceEntry {
	kind: NamespaceKind;
}

function kindFor(binding: WranglerBindingSpec): NamespaceKind {
	switch (binding.kind) {
		case "d1":
			return "d1 binding";
		case "kv":
			return "kv namespace";
		case "r2":
			return "r2 bucket";
		case "analytics_engine":
			return "analytics_engine dataset";
		case "rate_limiter":
			return "rate_limiter binding";
		case "queue":
			return "queue producer";
		case "var":
			return "var";
	}
}

function idFor(binding: WranglerBindingSpec): string {
	return binding.kind === "var" ? binding.name : binding.binding;
}

function assertNoNamespaceCollisions(
	payload: CodegenWranglerPayload,
	consumerR2Bindings: string[],
	consumerQueueBindings: string[],
): void {
	const seen = new Map<string, NamespaceEntry[]>();

	const push = (id: string, entry: NamespaceEntry) => {
		const bucket = seen.get(id);
		if (bucket) bucket.push(entry);
		else seen.set(id, [entry]);
	};

	for (const b of payload.bindings) push(idFor(b), { kind: kindFor(b) });
	for (const b of consumerR2Bindings)
		push(b, { kind: "r2 bucket (consumer wrangler.toml)" });
	for (const b of consumerQueueBindings)
		push(b, { kind: "queue producer (consumer wrangler.toml)" });
	for (const s of payload.secrets) push(s.name, { kind: "secret" });

	const conflicts: Array<{ id: string; entries: NamespaceEntry[] }> = [];
	for (const [id, entries] of seen) {
		if (entries.length > 1) conflicts.push({ id, entries });
	}
	if (conflicts.length === 0) return;

	const lines = conflicts.map(({ id, entries }) => {
		const shapes = entries.map((e) => e.kind).join(", ");
		return `  - "${id}" (registered as ${shapes})`;
	});
	throw new Error(
		`Duplicate wrangler identifier(s) — each name must be unique across bindings, vars, and secrets:\n${lines.join(
			"\n",
		)}\nRename one side (plugin identifier or consumer wrangler.toml entry).`,
	);
}

function rateLimitNamespaceId(workerName: string, binding: string): string {
	const input = `${workerName}/${binding}`;
	let hash = 0x811c9dc5;
	for (let i = 0; i < input.length; i++) {
		hash ^= input.charCodeAt(i);
		hash = Math.imul(hash, 0x01000193);
	}
	return String((hash >>> 0) % 2147483646 || 1);
}

function appendBindingsToTables(
	rawBindings: WranglerBindingSpec[],
	arrayTables: Array<{ path: string[]; entries: Record<string, TomlValue> }>,
	workerName: string,
): void {
	const bindings = [...rawBindings].sort((a, b) =>
		idFor(a).localeCompare(idFor(b)),
	);
	for (const b of bindings) {
		if (b.kind !== "d1") continue;
		const entry: Record<string, TomlValue> = {
			binding: b.binding,
			database_id: b.databaseId,
			database_name: b.databaseName,
		};
		if (b.migrationsDir) {
			entry.migrations_dir = isAbsolute(b.migrationsDir)
				? b.migrationsDir
				: posix.join("..", posix.normalize(b.migrationsDir));
		}
		arrayTables.push({ path: ["d1_databases"], entries: entry });
	}

	for (const b of bindings) {
		if (b.kind !== "kv") continue;
		arrayTables.push({
			path: ["kv_namespaces"],
			entries: { binding: b.binding, id: b.id },
		});
	}

	for (const b of bindings) {
		if (b.kind !== "r2") continue;
		arrayTables.push({
			path: ["r2_buckets"],
			entries: { binding: b.binding, bucket_name: b.bucketName },
		});
	}

	for (const b of bindings) {
		if (b.kind !== "queue") continue;
		arrayTables.push({
			path: ["queues", "producers"],
			entries: { binding: b.binding, queue: b.queue },
		});
	}
	for (const b of bindings) {
		if (b.kind !== "queue" || !b.consumer) continue;
		const { maxBatchSize, maxBatchTimeout, maxRetries } = b.consumer;
		arrayTables.push({
			path: ["queues", "consumers"],
			entries: {
				queue: b.queue,
				max_batch_size: maxBatchSize,
				max_batch_timeout: maxBatchTimeout,
				max_retries: maxRetries,
			},
		});
	}

	for (const b of bindings) {
		if (b.kind !== "analytics_engine") continue;
		if (b.dataset.length === 0) {
			throw new Error(
				`Invalid analytics_engine "${b.binding}": dataset must be a non-empty string.`,
			);
		}
		arrayTables.push({
			path: ["analytics_engine_datasets"],
			entries: { binding: b.binding, dataset: b.dataset },
		});
	}

	for (const b of bindings) {
		if (b.kind !== "rate_limiter") continue;
		const { limit, period } = b.simple;
		if (!Number.isInteger(limit) || limit <= 0) {
			throw new Error(
				`Invalid rate_limiter "${b.binding}": limit must be a positive integer (got limit=${limit}).`,
			);
		}
		if (period !== 10 && period !== 60) {
			throw new Error(
				`Invalid rate_limiter "${b.binding}": period must be 10 or 60 (got period=${period}).`,
			);
		}
		arrayTables.push({
			path: ["unsafe", "bindings"],
			entries: {
				name: b.binding,
				type: "ratelimit",
				namespace_id: rateLimitNamespaceId(workerName, b.binding),
				simple: { limit, period },
			},
		});
	}
}

export function aggregateDevVars(
	secrets: Array<{ name: string; devDefault: string }>,
): string | null {
	if (secrets.length === 0) return null;
	const lines = secrets.map(
		(s) => `${s.name}=${escapeDevVarValue(s.devDefault)}`,
	);
	return `${lines.join("\n")}\n`;
}

const UNQUOTED_SAFE = /^[A-Za-z0-9_./:@+-]*$/;

export function escapeDevVarValue(value: string): string {
	if (value === "") return '""';
	if (UNQUOTED_SAFE.test(value) && value === value.trim()) return value;
	const escaped = value
		.replace(/\\/g, "\\\\")
		.replace(/"/g, '\\"')
		.replace(/\n/g, "\\n")
		.replace(/\r/g, "\\r")
		.replace(/\t/g, "\\t")
		.replace(/\f/g, "\\f")
		.replace(/\v/g, "\\v");
	return `"${escaped}"`;
}

const RESOURCE_FIELDS = {
	d1: { table: ["d1_databases"], resource: "database_id" },
	kv: { table: ["kv_namespaces"], resource: "id" },
	r2: { table: ["r2_buckets"], resource: "bucket_name" },
	queue: { table: ["queues", "producers"], resource: "queue" },
	analytics_engine: {
		table: ["analytics_engine_datasets"],
		resource: "dataset",
	},
} as const;

function productionResource(binding: WranglerBindingSpec): string | null {
	switch (binding.kind) {
		case "d1":
			return binding.databaseId;
		case "kv":
			return binding.id;
		case "r2":
			return binding.bucketName;
		case "queue":
			return binding.queue;
		case "analytics_engine":
			return binding.dataset;
		default:
			return null;
	}
}

function tableAt(
	section: Record<string, TomlValue>,
	path: readonly string[],
): TomlValue[] {
	let at: TomlValue | undefined = section;
	for (const key of path) {
		if (typeof at !== "object" || at === null || Array.isArray(at)) return [];
		at = (at as Record<string, TomlValue>)[key];
	}
	return Array.isArray(at) ? at : [];
}

function overlayEnvironments(
	root: Record<string, TomlValue>,
	arrayTables: Array<{ path: string[]; entries: Record<string, TomlValue> }>,
	payload: CodegenWranglerPayload,
	workerName: string,
): void {
	const raw = root.env;
	if (raw === undefined) return;
	if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
		throw new Error(
			"Invalid wrangler.toml: `env` must be a table of environments.",
		);
	}
	for (const [name, value] of Object.entries(raw)) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) {
			throw new Error(`Invalid wrangler.toml: [env.${name}] must be a table.`);
		}
		const section = value as Record<string, TomlValue>;
		for (const binding of payload.bindings) {
			if (binding.kind === "var" || binding.kind === "rate_limiter") continue;
			const own = productionResource(binding);
			const { table, resource } = RESOURCE_FIELDS[binding.kind];
			const declared = tableAt(section, table).find(
				(entry) =>
					typeof entry === "object" &&
					entry !== null &&
					!Array.isArray(entry) &&
					entry.binding === binding.binding,
			) as Record<string, TomlValue> | undefined;
			if (declared === undefined) {
				throw new Error(
					`wrangler.toml [env.${name}] does not declare the ${binding.kind} binding "${binding.binding}": an environment never reaches the production resource. Add [[env.${name}.${table.join(".")}]] with binding = "${binding.binding}" and its own ${resource}.`,
				);
			}
			if (declared[resource] === own) {
				throw new Error(
					`wrangler.toml [env.${name}] binds "${binding.binding}" to the production ${resource} "${own}": give the environment its own ${resource}.`,
				);
			}
		}
		for (const binding of payload.bindings) {
			if (binding.kind !== "rate_limiter") continue;
			arrayTables.push({
				path: ["env", name, "unsafe", "bindings"],
				entries: {
					name: binding.binding,
					type: "ratelimit",
					namespace_id: rateLimitNamespaceId(
						`${workerName}-${name}`,
						binding.binding,
					),
					simple: {
						limit: binding.simple.limit,
						period: binding.simple.period,
					},
				},
			});
		}
		overlayVars(section, payload, `env.${name}.vars`);
		if (section.triggers === undefined) {
			section.triggers = { crons: [] };
		} else {
			assertTriggersMatchHandler(
				section,
				payload.worker?.scheduled === true,
				true,
			);
		}
		if (section.routes === undefined && section.route === undefined) {
			section.routes = [];
		}
	}
}

export function customMain(consumerWrangler: string | null): string | null {
	const main = parseConsumerWrangler(consumerWrangler).main;
	if (typeof main !== "string" || GENERATED_MAIN_VALUES.has(main)) return null;
	return main;
}

export function wranglerEnvironments(wrangler: string): string[] {
	const environments = parseToml(wrangler).env;
	if (
		typeof environments !== "object" ||
		environments === null ||
		Array.isArray(environments)
	)
		return [];
	return Object.keys(environments);
}

const STORES = ["d1_databases", "kv_namespaces", "r2_buckets"] as const;

function bindingsOf(table: unknown): string[] {
	if (typeof table !== "object" || table === null) return [];
	return STORES.flatMap((store) => {
		const entries: unknown = Reflect.get(table, store);
		return (Array.isArray(entries) ? entries : []).flatMap((entry: unknown) =>
			typeof entry === "object" &&
			entry !== null &&
			"binding" in entry &&
			typeof entry.binding === "string"
				? [entry.binding]
				: [],
		);
	});
}

export function unboundIn(wrangler: string, environment: string): string[] {
	const root = parseToml(wrangler);
	const environments: unknown = root.env;
	const own = bindingsOf(
		typeof environments === "object" && environments !== null
			? Reflect.get(environments, environment)
			: undefined,
	);
	return bindingsOf(root).filter((name) => !own.includes(name));
}

function requiredSecrets(
	existing: TomlValue | undefined,
	declared: readonly string[],
	where: string,
): Record<string, TomlValue> {
	let own: string[] = [];
	if (existing !== undefined) {
		const required =
			typeof existing === "object" &&
			existing !== null &&
			!Array.isArray(existing)
				? (existing as Record<string, TomlValue>).required
				: undefined;
		if (
			!Array.isArray(required) ||
			required.some((name) => typeof name !== "string")
		) {
			throw new Error(
				`Invalid wrangler.toml: [${where}] must be a table whose \`required\` lists secret names.`,
			);
		}
		own = required as string[];
		if (own.includes(DEV_FLAG)) {
			throw new Error(
				`wrangler.toml [${where}] requires ${DEV_FLAG}: it marks local dev, which \`slotform dev\` passes itself; a deployed Worker never has it.`,
			);
		}
	}
	return { required: [...new Set([...own, ...declared])].sort() };
}

function overlaySecrets(
	root: Record<string, TomlValue>,
	payload: CodegenWranglerPayload,
): void {
	if (payload.serve) {
		delete root.secrets;
		return;
	}
	const declared = payload.secrets.map((s) => s.name);
	root.secrets = requiredSecrets(root.secrets, declared, "secrets");
	const environments = root.env;
	if (
		typeof environments !== "object" ||
		environments === null ||
		Array.isArray(environments)
	)
		return;
	for (const [name, section] of Object.entries(environments)) {
		const table = section as Record<string, TomlValue>;
		table.secrets = requiredSecrets(
			table.secrets,
			declared,
			`env.${name}.secrets`,
		);
	}
}
