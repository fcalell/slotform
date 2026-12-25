import { Dock } from "@slotform/react-ui/components/old/dock";
import { Input } from "@slotform/react-ui/components/old/input";
import {
	connectOutput,
	type Engine,
	player,
	type Track,
} from "@slotform/react-ui/lib/player";
import { useLayoutEffect, useState } from "react";
import { expect, userEvent, waitFor } from "storybook/test";
import type { Examples } from "../example.ts";

const PEAKS = Array.from(
	{ length: 240 },
	(_, i) => 0.25 + 0.6 * Math.abs(Math.sin(i / 7) * Math.cos(i / 23)),
);

const RELEASE: Track[] = [
	{
		key: "standup",
		src: "/tracks/standup.ogg",
		title: "Monday standup",
		line: "Platform team · recorded",
		duration: 1384,
		peaks: { values: PEAKS },
	},
	{
		key: "retro",
		src: "/tracks/retro.ogg",
		title: "Release retro",
		line: "Platform team · recorded",
		duration: 2210,
	},
];

function silent(fails: boolean): Engine {
	return (report) => {
		let at = 0;
		let length: number | undefined;
		let paused = true;
		let level = { volume: 1, muted: false };
		return {
			load(track) {
				at = 0;
				paused = true;
				length = undefined;
				if (!track) return;
				queueMicrotask(() => {
					if (fails) return report.failed();
					length = track.duration;
					report.metadata();
				});
			},
			play() {
				paused = false;
				report.state(true);
			},
			pause() {
				paused = true;
				report.state(false);
			},
			time: () => at,
			length: () => length,
			ready: () => length !== undefined,
			seek(to) {
				at = to;
				report.time();
			},
			paused: () => paused,
			level: () => level,
			apply(volume, muted) {
				level = { volume, muted };
				report.volume();
			},
			cover() {},
			steps() {},
		};
	};
}

function Loaded(props: { fails?: boolean; note?: boolean }) {
	const [typed, setTyped] = useState("");
	useLayoutEffect(() => {
		connectOutput(silent(props.fails === true));
		player.load(RELEASE[0] as Track, RELEASE);
		return () => player.close();
	}, [props.fails]);
	return (
		<>
			{props.note ? (
				<Input
					label="Note"
					description="What to follow up on from the recording."
					value={typed}
					onChange={setTyped}
				/>
			) : null}
			<Dock />
		</>
	);
}

export const examples = {
	recording: {
		rest: () => <Loaded />,
		error: () => <Loaded fails />,
	},
	noted: {
		rest: {
			render: () => <Loaded note />,
			play: async ({ canvas }) => {
				const play = await waitFor(() =>
					canvas.getByRole("button", { name: /^Play/ }),
				);
				const note = canvas.getByRole("textbox", { name: "Note" });
				await userEvent.click(note);
				await userEvent.keyboard("ship it");
				await expect(note).toHaveValue("ship it");
				await expect(play).toBeVisible();
				await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
				await expect(note).toHaveFocus();
				await expect((note as HTMLInputElement).selectionStart).toBe(5);
				await expect(
					canvas.getByRole("button", { name: /^Play/ }),
				).toBeVisible();
				(document.activeElement as HTMLElement | null)?.blur();
				await userEvent.keyboard(" ");
				await waitFor(() =>
					expect(canvas.getByRole("button", { name: /^Pause/ })).toBeVisible(),
				);
			},
		},
	},
} satisfies Examples;
