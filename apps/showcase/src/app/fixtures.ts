import { ApiError } from "@slotform/api/error";
import { defineFixtures } from "@slotform/screens/fixtures";
import type { AppRouter } from "../../.slotform/worker";
import { ago } from "../roster/ago.ts";
import { dayAfter } from "../roster/day.ts";
import { HOURS, WEEKS } from "./fixtures/activity.ts";
import { CHANGES, DEPLOYS, STEPS } from "./fixtures/deploys.ts";
import { requests } from "./fixtures/requests.ts";
import { BANDS, OWNERS, SPRINT_TASKS } from "./fixtures/sprints.ts";

type Day = AppRouter["usage"]["requests"]["__output"][number];
type Member = AppRouter["members"]["list"]["__output"][number];
type Turn = AppRouter["assistant"]["history"]["__output"][number];

// The record a procedure answers for an id; one nothing holds answers not found.
function found<T>(record: T | undefined): T {
	if (record === undefined) throw new ApiError("NOT_FOUND");
	return record;
}

// ── Requests: a window over fifty thousand ──────────────────────────

type Sort = { column: "at" | "path" | "took"; direction: "asc" | "desc" };

// The whole set in the order asked for, kept: the same order is asked for once
// per page the view lands on.
const ordered = new Map<string, ReturnType<typeof requests>>();
function requestsBy(
	{ column, direction }: Sort = { column: "at", direction: "desc" },
) {
	const key = `${column}/${direction}`;
	let rows = ordered.get(key);
	if (!rows) {
		const sign = direction === "asc" ? 1 : -1;
		rows = [...requests()].sort((a, b) =>
			column === "took"
				? (a.took - b.took) * sign
				: String(a[column]).localeCompare(String(b[column])) * sign,
		);
		ordered.set(key, rows);
	}
	return rows;
}

const RELEASES: AppRouter["releases"]["list"]["__output"] = [
	{ id: "r1", name: "2.8.0", stage: "review", state: "waiting", age: ago(30) },
	{
		id: "r2",
		name: "2.7.3",
		stage: "review",
		state: "attention",
		age: ago(240),
	},
	{ id: "r3", name: "2.7.2", stage: "review", state: "waiting", age: ago(600) },
	{
		id: "r4",
		name: "2.7.1",
		stage: "staging",
		state: "running",
		age: ago(1440),
	},
	{ id: "r5", name: "2.7.0", stage: "staging", state: "done", age: ago(2880) },
	{
		id: "r6",
		name: "2.6.9",
		stage: "production",
		state: "done",
		age: ago(7200),
	},
];

// ── Projects: a column per stage ────────────────────────────────────

const STAGES = {
	building: [
		{ name: "acme-web", meta: "main · a41c9e2", age: ago(2) },
		{ name: "acme-api", meta: "main · 3f8b1d0", age: ago(6) },
	],
	preview: [
		{ name: "acme-docs", meta: "preview/search", age: ago(60) },
		{ name: "acme-admin", meta: "preview/roles", age: ago(180) },
		{ name: "acme-mail", meta: "preview/mjml", age: ago(1440) },
	],
	production: [
		{ name: "acme-cdn", meta: "main · e93a6c0", age: ago(1440) },
		{ name: "acme-status", meta: "main · 51aa7e3", age: ago(5760) },
	],
};

// The day the plan's month resets: the usage meters and the promotions
// left both answer it.
const RESETS = "Oct 31";

// Build minutes a day, the last 30 days, each day timed.
const MINUTES = [
	140, 160, 170, 150, 120, 110, 150, 170, 180, 160, 170, 120, 110, 160, 190,
	180, 170, 200, 130, 120, 170, 180, 210, 190, 180, 120, 110, 160, 170, 150,
];
const DAYS: Day[] = MINUTES.map((value, index) => {
	const day = dayAfter(index);
	return { day, value, at: day };
});

// Requests a day this week, by project.
const PROJECTS = ["acme-web", "acme-api", "acme-docs"];
const WEEK: Array<[string, number[]]> = [
	["Mon", [52_000, 31_000, 9_000]],
	["Tue", [61_000, 33_000, 8_000]],
	["Wed", [64_000, 41_000, 11_000]],
	["Thu", [58_000, 36_000, 14_000]],
	["Fri", [47_000, 30_000, 7_000]],
	["Sat", [21_000, 12_000, 4_000]],
	["Sun", [19_000, 10_000, 3_000]],
];
const REQUESTS: Day[] = WEEK.map(([day, values]) => ({
	day,
	value: values.reduce((sum, value) => sum + value, 0),
	parts: Object.fromEntries(
		PROJECTS.map((project, index) => [project, values[index] ?? 0]),
	),
	at: day,
}));

const MEMBERS: Member[] = [
	{
		id: "ana",
		name: "Ana Ruiz",
		email: "ana@acme.dev",
		role: "owner",
		team: "Platform",
		deploys: true,
		active: ago(2),
	},
	{
		id: "ben",
		name: "Ben Kaya",
		email: "ben@acme.dev",
		role: "admin",
		team: "Web",
		deploys: true,
		active: ago(18),
	},
	{
		id: "ema",
		name: "Ema Okafor",
		email: "ema@acme.dev",
		role: "member",
		team: "Platform",
		deploys: true,
		active: ago(60),
	},
	{
		id: "chen",
		name: "Chen Wu",
		email: "chen@acme.dev",
		role: "viewer",
		team: "Design",
		deploys: false,
		active: ago(60 * 26),
	},
	{
		id: "dara",
		name: "Dara Novak",
		email: "dara.novak@acme.dev",
		role: "member",
		team: "",
		deploys: false,
		active: ago(60 * 24 * 9),
	},
];

// A moment today at a clock time, as the ISO string a Message formats.
function today(time: string): string {
	const [hours = 0, minutes = 0] = time.split(":").map(Number);
	const at = new Date();
	at.setHours(hours, minutes, 0, 0);
	return at.toISOString();
}

const TURNS: Turn[] = [
	{
		id: "t1",
		author: "system",
		body: "Started from the failed deploy 0c5e4aa",
		at: today("09:53"),
		deploy: "d3",
	},
	{
		id: "t2",
		author: "you",
		body: "Why did the deploy of acme-web fail?",
		at: today("09:53"),
	},
	{
		id: "t3",
		author: "other",
		body: `The install failed: \`wrangler@4.12.0\` needs Node 20, and the build image is Node 18.

Pick one:

1. Move the build image to **Node 20** under Settings, then redeploy.
2. Pin \`wrangler\` back to \`^4.10.0\` in \`package.json\`.

Node 18 leaves the build images on Oct 12, so the first keeps working longer.`,
		at: today("09:54"),
	},
	{
		id: "t4",
		author: "you",
		body: "Move it to Node 20 and redeploy.",
		at: today("09:56"),
	},
	{
		id: "t5",
		author: "system",
		body: "Ana Ruiz redeployed a41c9e2",
		at: today("10:40"),
		deploy: "d1",
	},
	{
		id: "t6",
		author: "other",
		body: "The redeploy is building on Node 20. The install restored its cache, so it should be ready in about two minutes.",
		at: today("10:41"),
	},
];

// The data of every procedure the app calls, and an example value for each
// route `$param`: the screens workbench answers from these.
export default defineFixtures<AppRouter>(
	{
		deploys: {
			// The cursor is the index of a page's first deploy.
			list: ({ cursor, limit }) => {
				const from = Number(cursor ?? 0);
				const to = from + (limit ?? DEPLOYS.length);
				return {
					data: DEPLOYS.slice(from, to),
					nextCursor: to < DEPLOYS.length ? String(to) : null,
				};
			},
			get: ({ id }) => {
				const deploy = found(DEPLOYS.find((each) => each.id === id));
				const { description, notes } = found(CHANGES[id]);
				return { ...deploy, description, notes, region: "fra", steps: STEPS };
			},
			files: ({ id }) => found(CHANGES[id]).files,
			log: ({ id }) => found(CHANGES[id]).log,
			remove: () => undefined,
			removePreviews: () => undefined,
		},
		requests: {
			list: ({ q, offset = 0, limit = 20, sort }) => {
				const rows = requestsBy(sort);
				const matching = q ? rows.filter((row) => row.path.includes(q)) : rows;
				return {
					data: matching.slice(offset, offset + limit),
					total: matching.length,
					offset,
				};
			},
			remove: () => undefined,
		},
		flow: {
			graph: () => ({
				steps: [
					{
						id: "start",
						role: "start",
						title: "Push",
						line: "main",
						status: "done",
					},
					{
						id: "build",
						role: "step",
						title: "Build",
						line: "Install and bundle",
						status: "running",
					},
					{
						id: "ship",
						role: "end",
						title: "Ship",
						line: "Production",
						status: "waiting",
					},
					{
						id: "canary",
						role: "end",
						title: "Canary",
						line: "A tenth of traffic",
						status: "waiting",
					},
					{
						id: "preview",
						role: "end",
						title: "Preview",
						line: "A branch address",
						status: "waiting",
					},
					{
						id: "hold",
						role: "end",
						title: "Hold",
						line: "Back to review",
						status: "waiting",
					},
				],
				// The build has four ways out, side by side: wider than the canvas's
				// Pane with the step's Pane open beside it at 1920 px, so the step
				// screen draws a chosen node the view pans to, and wider than a
				// phone's pane, so the test run at 320 opens the overview.
				links: [
					{ id: "start-build", from: "start", to: "build" },
					{ id: "build-ship", from: "build", to: "ship", label: "when green" },
					{
						id: "build-canary",
						from: "build",
						to: "canary",
						label: "when staged",
					},
					{
						id: "build-preview",
						from: "build",
						to: "preview",
						label: "on a branch",
					},
					{ id: "build-hold", from: "build", to: "hold", label: "when red" },
				],
			}),
		},
		projects: { list: ({ stage }) => STAGES[stage] },
		keys: {
			// The request the draft would send; the token is only counted.
			preview: ({ name, scope, tokenLength }) => [
				{ label: "Endpoint", value: "POST /v1/keys" },
				{ label: "Name", value: name || "Not set" },
				{ label: "Scope", value: scope ?? "read" },
				{
					label: "Token",
					value: tokenLength ? `${tokenLength} characters, masked` : "Not set",
				},
			],
			create: () => ({ id: "key-1" }),
		},
		releases: {
			list: ({ stage }) =>
				RELEASES.filter((release) => !stage || release.stage === stage),
			quota: () => ({ left: 2, resets: RESETS }),
			stages: () => [
				{ value: "review", label: "In review", count: 3 },
				{ value: "staging", label: "Staging", count: 2 },
				{ value: "production", label: "Production", count: 1 },
			],
			shipped: () => ({ count: 14 }),
			rolledBack: () => ({ count: 2 }),
		},
		activity: { weeks: () => WEEKS, hours: () => HOURS },
		sprints: {
			tasks: () => SPRINT_TASKS,
			bands: () => BANDS,
			owners: () => OWNERS,
			assign: () => undefined,
		},
		usage: {
			month: () => ({
				resets: RESETS,
				meters: [
					{
						label: "Requests",
						value: 412_000,
						max: 1_000_000,
						unit: "requests",
						meta: "412,000 of 1M requests",
					},
					{
						label: "Build minutes used this billing month",
						value: 5_640,
						max: 6_000,
						unit: "minutes",
						meta: "5,640 of 6,000 minutes, 360 left",
					},
					{
						label: "Storage",
						value: 11.8,
						max: 10,
						unit: "GB",
						meta: "1.8 GB over, billed at the end of the month",
					},
				],
			}),
			requests: () => REQUESTS,
			minutes: () => DAYS,
			// None ran this week.
			cron: () => [],
			plan: () => ({
				billed: {
					label: "Billed",
					values: ["$120 a month", "$480 a month, from Oct 14"],
				},
				facts: [
					{ label: "Requests", values: ["1M a month", "10M a month"] },
					{
						label: "Build minutes",
						values: ["6,000 a month", "25,000 a month"],
					},
					{ label: "Storage", values: ["10 GB", "100 GB"] },
					{ label: "Audit log", values: ["Not included", "Kept 90 days"] },
				],
			}),
			upgrade: () => undefined,
		},
		domains: {
			list: () => [
				{
					name: "acme.dev",
					state: "done",
					meta: "Primary · certificate valid",
				},
				{
					name: "www.acme.dev",
					state: "done",
					meta: "Redirects to acme.dev",
				},
				{ name: "shop.acme.dev", state: "waiting", meta: "Waiting for DNS" },
			],
			verify: () => undefined,
		},
		assistant: { history: () => TURNS },
		tasks: {
			list: () => [
				{
					id: "k1",
					title: "Review the failed deploy of acme-web",
					meta: "Today",
				},
				{
					id: "k2",
					title: "Renew the acme.dev certificate",
					meta: "In 3 days",
				},
				{
					id: "k3",
					title: "Invite the new on-call engineer",
					meta: "This week",
				},
				{
					id: "k4",
					title: "Move the build image to Node 20",
					meta: "Next week",
				},
				{
					id: "k5",
					title: "Prune the stale preview deploys",
					meta: "Next week",
				},
			],
		},
		members: {
			list: () => MEMBERS,
			update: ({ id, ...change }) => ({
				...found(MEMBERS.find((each) => each.id === id)),
				...change,
			}),
			invite: () => undefined,
			revokeInvitation: () => undefined,
		},
		settings: {
			general: () => ({
				name: "Acme",
				slug: "acme",
				about:
					"Production and preview deploys for the Acme storefront and its API.",
				region: "fra",
			}),
			save: () => undefined,
		},
		// Endpoints whose URL is the row's line beside a fact and an act: the URL
		// breaks at its separators at a phone's width.
		webhooks: {
			list: () => [
				{
					id: "w1",
					name: "Deploy alerts",
					url: "https://hooks.chat.example/services/T04ACME/B07DEPLOYS/deploy-events.json",
					added: "Thu, Feb 12, 11:00",
				},
				{
					id: "w2",
					name: "Inspector",
					url: "https://inspector.example/client.json",
					added: "Mon, Mar 2, 09:30",
				},
			],
		},
		devices: {
			list: () => ["Ana's Pixel 9"],
			unpair: () => undefined,
		},
		account: {
			request: () => ({ email: "ana@acme.dev" }),
		},
		auth: {
			signIn: {
				sendOtp: ({ email }) => ({ email }),
				verifyOtp: () => undefined,
			},
		},
		workspaces: {
			list: () => [
				{ name: "Acme", meta: "12 members" },
				{ name: "Globex", meta: "4 members" },
				{ name: "Initech", meta: "31 members" },
				{ name: "Hooli", meta: "9 members" },
			],
		},
	},
	{
		deployId: "d1",
		stepId: "install",
		// A step screen is drawn on another deploy than the rest.
		"/_app/deploys/$deployId/steps/$stepId": { deployId: "d3" },
		// The flow's step screen opens the step the canvas stands furthest from.
		"/_app/flow/$stepId": { stepId: "hold" },
	},
);
