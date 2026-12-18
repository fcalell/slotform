import { readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { WIDTHS } from "../widths.ts";
import { withLease } from "./browser.ts";
import {
	closeAfter,
	DEFAULT_MODE,
	messageOf,
	Page,
	parseMode,
	parseWidth,
	printRun,
	signIn,
	target,
} from "./shoot.ts";

const REACT_MS = 150;

const KINDS = {
	goto: "string",
	open: "string",
	key: "string",
	type: "string",
	fx: "string",
	shot: "string",
	offline: "boolean",
	scroll: "number",
} as const;

type Kind = keyof typeof KINDS;

interface Values {
	string: string;
	boolean: boolean;
	number: number;
}

type Step = {
	[K in Kind]: { [P in K]: Values[(typeof KINDS)[K]] } & (K extends "scroll"
		? { in?: string }
		: unknown);
}[Kind];

interface Plan {
	each: { width: number; mode: string }[];
	steps: Step[];
}

const isKind = (key: string): key is Kind => key in KINDS;

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

function parsePlan(text: string): Plan {
	const plan: unknown = JSON.parse(text);
	const items = isRecord(plan) ? plan.steps : undefined;
	if (!Array.isArray(items) || items.length === 0)
		throw new Error('the plan has no steps: expected { "steps": [...] }');
	const steps = items.map((raw: unknown, index): Step => {
		const at = `step ${index + 1} ${JSON.stringify(raw)}`;
		if (!isRecord(raw)) throw new Error(`${at} is not an object`);
		const keys = Object.keys(raw).filter(
			(key) => !(key === "in" && "scroll" in raw),
		);
		const [kind] = keys;
		if (keys.length !== 1 || kind === undefined || !isKind(kind))
			throw new Error(
				`${at}: a step has exactly one of ${Object.keys(KINDS).join(", ")}`,
			);
		if (typeof raw[kind] !== KINDS[kind])
			throw new Error(`${at}: ${kind} takes a ${KINDS[kind]}`);
		if ("in" in raw && typeof raw.in !== "string")
			throw new Error(`${at}: in takes a CSS selector`);
		return raw as Step;
	});
	const given = isRecord(plan) ? plan.each : undefined;
	if (given !== undefined && !Array.isArray(given))
		throw new Error('each: expected a list of { "width": <px>, "mode": ... }');
	const each = (given ?? WIDTHS.map((width) => ({ width }))).map(
		(entry: unknown) => {
			if (!isRecord(entry))
				throw new Error(`each: ${JSON.stringify(entry)} is not an object`);
			const mode = entry.mode ?? DEFAULT_MODE;
			return {
				width: parseWidth(entry.width, `each: width ${String(entry.width)}`),
				mode: parseMode(mode, `each: mode ${String(mode)}`),
			};
		},
	);
	return { each, steps };
}

const fill = (text: string, fx: string): string =>
	text.replaceAll("{{fx}}", () => fx);

async function run(page: Page, steps: Step[]): Promise<void> {
	let fx = "";
	for (const [index, step] of steps.entries()) {
		const at = `step ${index + 1} ${JSON.stringify(step)}`;
		try {
			if ("goto" in step) await page.goto(fill(step.goto, fx));
			else if ("open" in step) await page.open(fill(step.open, fx));
			else if ("key" in step) {
				await page.tab.key(step.key);
				await sleep(REACT_MS);
			} else if ("type" in step) {
				await page.tab.type(fill(step.type, fx));
				await sleep(REACT_MS);
			} else if ("fx" in step) {
				const path = JSON.stringify(
					new URL(fill(step.fx, fx), page.target.url).href,
				);
				fx = await page.tab.evaluate<string>(
					`fetch(${path}, { credentials: "include" }).then((r) => r.text())`,
				);
			} else if ("shot" in step) await page.shoot(step.shot);
			else if ("offline" in step) await page.tab.offline(step.offline);
			else {
				const scroller = step.in
					? `document.querySelector(${JSON.stringify(step.in)})`
					: "document.scrollingElement";
				await page.tab.evaluate(`${scroller}.scrollTop = ${step.scroll}`);
				await sleep(REACT_MS);
			}
		} catch (error) {
			throw new Error(`${at}: ${messageOf(error)}`);
		}
	}
}

export async function drive(
	file: string,
	flags: Record<string, unknown>,
	cwd: string,
	env: NodeJS.ProcessEnv,
): Promise<void> {
	const plan = parsePlan(readFileSync(file, "utf8"));
	const app = target(flags, cwd);
	const pages: Page[] = [];
	await withLease(env, async (lease) => {
		const scope = await lease.context();
		await signIn(scope, app);
		for (const [index, { width, mode }] of plan.each.entries()) {
			const page = await Page.open(scope, app, width, mode);
			pages.push(page);
			await closeAfter(page.tab, async () => {
				try {
					await run(page, plan.steps);
				} catch (error) {
					page.report(messageOf(error));
				}
			});
			if (page.review(plan.each.length - index - 1)) break;
		}
	});
	printRun("slotform screens drive", pages);
}
