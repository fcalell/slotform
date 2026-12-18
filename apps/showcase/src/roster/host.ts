import type { AxNode, StoryHost } from "@slotform/screens/host";
import type { StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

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
