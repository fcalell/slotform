import { readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { DESKTOP } from "../widths.ts";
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

const REDACTED = "[redacted]";

const KINDS = {
	goto: "string",
	open: "string",
	key: "string",
	type: "string",
	fx: "string",
	shot: "string",
	expect: "string",
	offline: "boolean",
	scroll: "number",
	resize: "number",
	zoom: "number",
	text: "number",
	pointer: "string",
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
	width: number;
	mode: string;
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
		const at = `step ${index + 1} ${JSON.stringify(isRecord(raw) && "type" in raw ? { ...raw, type: REDACTED } : raw)}`;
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
	if (isRecord(plan) && "each" in plan)
		throw new Error(
			'each is gone: a plan runs once, in one tab, and changes size with { "resize": <px> } steps, so an interaction is followed through reflow and never replayed',
		);
	const start = isRecord(plan) ? plan : {};
	const width = parseWidth(
		start.width ?? DESKTOP,
		`width ${String(start.width)}`,
	);
	const mode = parseMode(
		start.mode ?? DEFAULT_MODE,
		`mode ${String(start.mode)}`,
	);
	const shots = new Set<string>();
	let at = width;
	for (const [index, step] of steps.entries()) {
		if ("resize" in step)
			at = parseWidth(step.resize, `step ${index + 1}: resize ${step.resize}`);
		if ("shot" in step) {
			const key = `${step.shot} at ${at}px`;
			if (shots.has(key))
				throw new Error(
					`step ${index + 1}: a shot named ${key} is already taken; name each shot once per size so no evidence is overwritten`,
				);
			shots.add(key);
		}
	}
	for (const [index, step] of steps.entries()) {
		const next = steps[index + 1];
		if ("pointer" in step && !["touch", "mouse"].includes(step.pointer))
			throw new Error(`step ${index + 1}: pointer is touch or mouse`);
		for (const percent of [
			"zoom" in step ? step.zoom : 100,
			"text" in step ? step.text : 100,
		])
			if (percent < 100 || percent > 400)
				throw new Error(
					`step ${index + 1}: zoom and text are percents from 100 to 400`,
				);
		if ("expect" in step && !(next && "shot" in next))
			throw new Error(
				`step ${index + 1}: expect says what the next shot should show, so a shot follows it`,
			);
	}
	return { width, mode, steps };
}

const fill = (text: string, fx: string): string =>
	text.replaceAll("{{fx}}", () => fx);

const shown = (step: Step): string =>
	JSON.stringify("type" in step ? { type: REDACTED } : step);

const redact = (text: string, fx: string): string =>
	fx === "" ? text : text.replaceAll(fx, REDACTED);

async function run(page: Page, steps: Step[]): Promise<void> {
	let fx = "";
	for (const [index, step] of steps.entries()) {
		const at = `step ${index + 1} ${shown(step)}`;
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
			else if ("expect" in step) page.expects(step.expect);
			else if ("resize" in step) await page.resize(step.resize);
			else if ("zoom" in step) await page.zoom(step.zoom);
			else if ("text" in step) await page.text(step.text);
			else if ("pointer" in step)
				await page.pointer(step.pointer === "touch" ? "touch" : "mouse");
			else if ("offline" in step) await page.tab.offline(step.offline);
			else {
				const scroller = step.in
					? `document.querySelector(${JSON.stringify(step.in)})`
					: "document.scrollingElement";
				await page.tab.evaluate(`${scroller}.scrollTop = ${step.scroll}`);
				await sleep(REACT_MS);
			}
		} catch (error) {
			throw new Error(`${at}: ${redact(messageOf(error), fx)}`);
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
		const page = await Page.open(scope, app, plan.width, plan.mode);
		pages.push(page);
		await closeAfter(page.tab, async () => {
			try {
				await run(page, plan.steps);
			} catch (error) {
				page.report(messageOf(error));
			}
		});
		page.review(0);
	});
	printRun("slotform screens drive", pages);
}
