import type { AxNode, StoryHost } from "@slotform/screens/host";
import type { StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import { LATER_MS } from "./example.ts";

export type PlayContext = Parameters<NonNullable<StoryObj["play"]>>[0];

export function hostOf(loaded: Record<string, unknown>): StoryHost {
	const host = loaded.host as StoryHost | undefined;
	if (!host)
		throw new Error(
			"this play reads the accessibility tree and drives widths: run it with `pnpm --filter showcase test-stories`",
		);
	return host;
}

export async function axNode(
	host: StoryHost,
	role: string,
	name: string | RegExp,
): Promise<AxNode> {
	const tree = await host.ax();
	const found = tree.filter(
		(node) =>
			node.role === role &&
			(typeof name === "string" ? node.name === name : name.test(node.name)),
	);
	await expect(
		found.length,
		`one ${role} named ${String(name)} in ${tree.map((n) => `${n.role} "${n.name}"`).join(", ")}`,
	).toBe(1);
	return found[0] as AxNode;
}

export async function axNone(
	host: StoryHost,
	role: string,
	name: string | RegExp,
): Promise<void> {
	const tree = await host.ax();
	await expect(
		tree.filter(
			(node) =>
				node.role === role &&
				(typeof name === "string" ? node.name === name : name.test(node.name)),
		),
	).toEqual([]);
}

export async function tabTo(host: StoryHost, element: Element): Promise<void> {
	for (let presses = 0; presses < 24; presses++) {
		await host.key("Tab");
		if (document.activeElement === element) return;
	}
	throw new Error(`Tab never reached ${element.outerHTML.slice(0, 120)}`);
}

export function blockedLink(name: string, reason: RegExp) {
	return async ({ canvas, canvasElement, loaded, userEvent }: PlayContext) => {
		const host = hostOf(loaded);
		const at = location.href;
		await axNone(host, "link", name);
		const node = await axNode(host, "button", name);
		await expect(node.states.disabled).toBe(true);
		await expect(canvasElement.querySelector("a[href]")).toBeNull();
		const control = canvas.getByRole("button", { name });
		await tabTo(host, control);
		await host.key("Enter");
		await expect(await canvas.findByText(reason)).toBeVisible();
		await userEvent.click(control);
		await expect(location.href).toBe(at);
	};
}

const LIVE =
	'[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"], [role="log"], [role="alertdialog"]';

function spoken(region: Element): string {
	let said = "";
	const walk = (node: Node) => {
		for (const child of node.childNodes) {
			if (child.nodeType === Node.TEXT_NODE) said += child.textContent ?? "";
			if (!(child instanceof Element)) continue;
			if (child.closest('[aria-hidden="true"]') || child.hasAttribute("hidden"))
				continue;
			if (child.matches(LIVE) || child.getAttribute("aria-live") === "off")
				continue;
			walk(child);
		}
	};
	walk(region);
	return said.replace(/\s+/g, " ").trim();
}

export interface Listening {
	heard(): string[];
	stop(): void;
}

export function listen(): Listening {
	const last = new Map<Element, string>();
	for (const region of document.querySelectorAll(LIVE))
		last.set(region, spoken(region));
	const heard: string[] = [];
	const hear = () => {
		for (const region of document.querySelectorAll(LIVE)) {
			const before = last.get(region) ?? "";
			const now = spoken(region);
			last.set(region, now);
			if (now === before || now === "") continue;
			const added =
				region.getAttribute("role") === "log" && now.startsWith(before)
					? now.slice(before.length).trim()
					: now;
			if (added !== "") heard.push(added);
		}
	};
	const watch = new MutationObserver(hear);
	watch.observe(document.body, {
		subtree: true,
		childList: true,
		characterData: true,
		attributes: true,
		attributeFilter: ["aria-hidden", "aria-live", "role", "hidden"],
	});
	return { heard: () => [...heard], stop: () => watch.disconnect() };
}

const SETTLE_MS = 800;

export const OUTLASTS = { timeout: LATER_MS * 2 };

export const ANSWERED = { timeout: 5_000 };

export async function heardOnce(
	listening: Listening,
	said: string | RegExp,
): Promise<void> {
	const saying = () =>
		listening
			.heard()
			.filter((one) =>
				typeof said === "string" ? one.includes(said) : said.test(one),
			);
	await waitFor(() => expect(saying().length).toBeGreaterThan(0), OUTLASTS);
	await new Promise((settled) => setTimeout(settled, SETTLE_MS));
	await expect(saying(), listening.heard().join(" | ")).toHaveLength(1);
}

export async function heardNothing(
	listening: Listening,
	over: number,
): Promise<void> {
	await new Promise((settled) => setTimeout(settled, over));
	await expect(listening.heard()).toEqual([]);
}
