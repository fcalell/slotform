import { definePlays } from "@slotform/screens/plays";
import { expect, userEvent, waitFor, within } from "storybook/test";

const rowLinks = (canvas: HTMLElement) =>
	[
		...canvas.querySelectorAll<HTMLAnchorElement>(
			'[data-row] a[href^="/deploys/d"]',
		),
	].filter((link) => /^\/deploys\/d\d+$/.test(link.getAttribute("href") ?? ""));

export default definePlays({
	"/_app/deploys/": {
		data: async ({ canvasElement, host }) => {
			const canvas = within(canvasElement);
			await host.width(1920);
			const search = await canvas.findByRole("searchbox");
			await userEvent.type(search, "main");
			await waitFor(() => expect(rowLinks(canvasElement)).toHaveLength(3));
			const origin = rowLinks(canvasElement).find(
				(link) => link.getAttribute("href") === "/deploys/d3",
			);
			await expect(origin).toBeDefined();
			await userEvent.click(origin as HTMLAnchorElement);
			await canvas.findByRole("heading", { name: "Pin wrangler to 4.12" });
			await host.width(390);
			await userEvent.click(await canvas.findByRole("link", { name: "Back" }));
			await waitFor(() => expect(document.activeElement).toBe(origin));
			await expect(canvas.getByRole("searchbox")).toHaveValue("main");
			await expect(rowLinks(canvasElement)).toHaveLength(3);
			const at = (origin as HTMLAnchorElement).getBoundingClientRect();
			await expect(at.top >= 0 && at.bottom <= innerHeight).toBe(true);
			await expect(
				canvas.queryByRole("heading", { name: "Pin wrangler to 4.12" }),
			).toBeNull();
		},
	},
});
