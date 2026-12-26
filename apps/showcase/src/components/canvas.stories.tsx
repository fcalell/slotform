import { type Box, Canvas } from "@slotform/react-ui/components/canvas";
import { Segments } from "@slotform/react-ui/components/segments";
import { useState } from "react";

export default {
	title: "Components/Canvas",
	parameters: { layout: "fullscreen" },
};

const CARDS: (Box & { name: string })[] = Array.from(
	{ length: 12 },
	(_, index) => ({
		name: `Card ${index + 1}`,
		x: (index % 4) * 320,
		y: Math.floor(index / 4) * 180,
		width: 240,
		height: 100,
	}),
);

const SIZE = { width: 1200, height: 460 };

function Board({ start, most }: { start: number; most?: number }) {
	const [open, setOpen] = useState<string>();
	const [view, setView] = useState<"all" | "own">("all");
	return (
		<div
			data-look=""
			className="@container/app h-dvh bg-page font-sans text-ink antialiased"
		>
			<Canvas
				label="Cards"
				board={SIZE}
				start={start}
				most={most}
				first={CARDS[0]}
				focus={CARDS.find(({ name }) => name === open)}
				tools={
					<Segments
						raised
						label="Cards"
						options={[
							{ value: "all", label: "All" },
							{ value: "own", label: "Mine" },
						]}
						value={view}
						onChange={setView}
					/>
				}
			>
				{() =>
					CARDS.map(({ name, x, y, width, height }) => (
						<button
							key={name}
							type="button"
							aria-current={open === name || undefined}
							onClick={() => setOpen(name)}
							className={`absolute rounded-2xl bg-surface font-semibold text-body ${open === name ? "outline-2 outline-ink" : ""}`}
							style={{ left: x, top: y, width, height }}
						>
							{name}
						</button>
					))
				}
			</Canvas>
		</div>
	);
}

export const Usual = () => <Board start={0.3} />;

export const Close = () => <Board start={1} most={1} />;
