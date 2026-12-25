import { Canvas } from "@slotform/react-ui/components/old/canvas";
import { Pane } from "@slotform/react-ui/components/old/pane";
import { Panes } from "@slotform/react-ui/components/old/shell";
import type { CanvasNode, CanvasPoint } from "@slotform/ui-core/descriptors";
import { type ReactNode, useState } from "react";
import { expect, userEvent, waitFor } from "storybook/test";
import type { Examples } from "../example.ts";
import { readIn } from "../reads.ts";

const STEPS: readonly CanvasNode[] = [
	{ id: "push", icon: "Play", role: "start", title: "Push to main" },
	{
		id: "build",
		icon: "Cog",
		role: "step",
		title: "Build",
		line: "pnpm build",
		status: { tone: "done" },
	},
	{
		id: "checks",
		icon: "Cog",
		role: "step",
		title: "Checks",
		line: "pnpm check",
		status: { tone: "failed" },
	},
	{ id: "release", icon: "Flag", role: "end", title: "Release" },
];

const LINKS = [
	{ id: "push-build", from: "push", to: "build" },
	{ id: "build-checks", from: "build", to: "checks" },
	{ id: "checks-release", from: "checks", to: "release" },
];

const BRANCHES = LINKS.map((link) =>
	link.id === "checks-release" ? { ...link, label: "Passed" } : link,
);

const RUN = {
	nodes: ["push", "build", "checks"],
	edges: ["push-build", "build-checks"],
	at: "checks",
};

function Filled(props: { children: ReactNode }) {
	return (
		<div className="flex h-dvh">
			<Panes title="Pipelines">
				<Pane fill>{props.children}</Pane>
			</Panes>
		</div>
	);
}

function Pipeline(props: { state: "rest" | "loading" | "empty" | "error" }) {
	return (
		<Filled>
			<Canvas
				label="Push to production"
				nodes={readIn("canvas/pipeline", props.state, STEPS, [])}
				edges={LINKS}
				path={RUN}
			/>
		</Filled>
	);
}

function Editing() {
	const [selected, setSelected] = useState<string>();
	const [moved, setMoved] = useState<Record<string, CanvasPoint>>({});
	return (
		<Filled>
			<Canvas
				label="Push to production"
				nodes={STEPS.map((step) => {
					const at = moved[step.id];
					return at ? { ...step, position: at } : step;
				})}
				edges={LINKS}
				selected={selected}
				onSelect={(id) => setSelected(id ?? undefined)}
				onMove={(id, position) =>
					setMoved((last) => ({ ...last, [id]: position }))
				}
			/>
		</Filled>
	);
}

function Choosing() {
	const [selected, setSelected] = useState<string>();
	return (
		<Filled>
			<Canvas
				label="Push to production"
				nodes={STEPS}
				edges={BRANCHES}
				selected={selected}
				onSelect={(id) => setSelected(id ?? undefined)}
			/>
		</Filled>
	);
}

export const examples = {
	pipeline: {
		rest: () => <Pipeline state="rest" />,
		loading: () => <Pipeline state="loading" />,
		empty: () => <Pipeline state="empty" />,
		error: () => <Pipeline state="error" />,
	},
	choosing: {
		rest: () => <Choosing />,
		selected: {
			render: () => <Choosing />,
			play: async ({ canvas }) => {
				const out = await waitFor(() =>
					canvas.getByRole("button", { name: "Zoom out" }),
				);
				for (
					let step = 0;
					step < 4 && getComputedStyle(out).pointerEvents !== "none";
					step++
				) {
					await userEvent.click(out);
					await new Promise((settle) => setTimeout(settle, 250));
				}
				const named = () => canvas.getByRole("button", { name: /Passed/ });
				await waitFor(() => named());
				canvas.getAllByRole("button", { name: "Fit" })[0]?.focus();
				for (let tab = 0; tab < 12 && document.activeElement !== named(); tab++)
					await userEvent.tab({ shift: true });
				await expect(named()).toHaveFocus();
				await userEvent.keyboard("{Enter}");
				const edge = named();
				await waitFor(() =>
					expect(edge).toHaveAttribute("aria-current", "true"),
				);
				const style = getComputedStyle(edge);
				const box = edge.getBoundingClientRect();
				await expect(Number(style.opacity)).toBe(1);
				await expect(style.visibility).toBe("visible");
				await expect(box.width).toBeGreaterThan(0);
				await expect(box.height).toBeGreaterThan(0);
			},
		},
	},
	editing: {
		rest: () => <Editing />,
		selected: {
			render: () => <Editing />,
			play: async ({ canvas }) => {
				await waitFor(() =>
					expect(
						canvas.getByRole("region", { name: "Push to production" }),
					).not.toHaveAttribute("aria-busy"),
				);
				const build = canvas.getByRole("button", { name: /^Build(?! →)/ });
				build.focus();
				const before = build.getBoundingClientRect();
				await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
				await waitFor(() =>
					expect(build.getBoundingClientRect().left).toBeGreaterThan(
						before.left,
					),
				);
				await expect(build).toHaveFocus();
				await userEvent.keyboard("{Enter}");
				await waitFor(() =>
					expect(
						canvas.getByRole("button", { name: /^Build(?! →)/ }),
					).toHaveAttribute("aria-current", "true"),
				);
			},
		},
	},
} satisfies Examples;
