import { Canvas } from "@slotform/react-ui/components/canvas";
import type { CanvasNode, CanvasPoint } from "@slotform/ui-core/descriptors";
import { useState } from "react";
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

const RUN = {
	nodes: ["push", "build", "checks"],
	edges: ["push-build", "build-checks"],
	at: "checks",
};

function Pipeline(props: { state: "rest" | "loading" | "empty" | "error" }) {
	return (
		<Canvas
			label="Push to production"
			nodes={readIn("canvas/pipeline", props.state, STEPS, [])}
			edges={LINKS}
			path={RUN}
		/>
	);
}

function Editing() {
	const [selected, setSelected] = useState<string>();
	const [moved, setMoved] = useState<Record<string, CanvasPoint>>({});
	return (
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
	);
}

export const examples = {
	pipeline: {
		rest: () => <Pipeline state="rest" />,
		loading: () => <Pipeline state="loading" />,
		empty: () => <Pipeline state="empty" />,
		error: () => <Pipeline state="error" />,
	},
	editing: {
		rest: () => <Editing />,
		selected: {
			render: () => <Editing />,
			play: async ({ canvas }) => {
				const build = await waitFor(() =>
					canvas.getByRole("button", { name: /^Build(?! →)/ }),
				);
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
