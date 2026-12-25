import type { CanvasGroup } from "@slotform/ui-core/descriptors";
import {
	BODY_SIZE,
	MEASURE_CHARACTERS,
	SANS_ADVANCE,
	TYPE_SCALE,
} from "@slotform/ui-core/tokens";
import { type Box, spreadBoxes } from "./geometry.ts";
import { EXTENT } from "./view.ts";

export const TEXT_FLOOR = Math.round(
	BODY_SIZE.desktop * TYPE_SCALE.caption.size,
);

export const OVERVIEW_FLOOR = 0.5;

export const UNZOOM_VAR = "--canvas-unzoom";
export const UNZOOM = { scale: `var(${UNZOOM_VAR})` };

export function belowFloor(zoom: number, text: number, floor: number): boolean {
	return zoom * text < floor;
}

export function minZoomFor(
	boxes: readonly Box[],
	glyph: number,
	pair: number,
): number {
	const [lowest] = EXTENT;
	let nearest = Number.POSITIVE_INFINITY;
	boxes.forEach((one, index) => {
		for (const two of boxes.slice(index + 1))
			nearest = Math.min(
				nearest,
				Math.max(
					Math.abs(one.x + one.width / 2 - (two.x + two.width / 2)),
					Math.abs(one.y + one.height / 2 - (two.y + two.height / 2)),
				),
			);
	});
	const space = nearest - pair;
	if (space <= 0) return 1;
	return Math.min(1, Math.max(lowest, (glyph + 2 * pair) / space));
}

export function nameCap(meta: number): number {
	return Math.ceil(MEASURE_CHARACTERS["measure-short"] * SANS_ADVANCE * meta);
}

export function overviewFloorFor(
	boxes: readonly Box[],
	glyph: number,
	width: number,
	air: number,
): number {
	let need = 0;
	boxes.forEach((one, index) => {
		for (const two of boxes.slice(index + 1)) {
			const across = Math.abs(one.x + one.width / 2 - (two.x + two.width / 2));
			const down = Math.abs(one.y + one.height / 2 - (two.y + two.height / 2));
			need = Math.max(
				need,
				Math.min(
					across === 0 ? Number.POSITIVE_INFINITY : (width + air) / across,
					down === 0 ? Number.POSITIVE_INFINITY : (glyph + air) / down,
				),
			);
		}
	});
	return Math.min(1, Math.max(OVERVIEW_FLOOR, need));
}

export function routeSide(zoom: number, glyph: number, step: number): number {
	if (!belowFloor(zoom, TEXT_FLOOR, TEXT_FLOOR)) return 0;
	return Math.ceil(glyph / zoom / step) * step;
}

function glyphBoxes(
	boxes: ReadonlyMap<string, Box>,
	side: number,
): Map<string, Box> {
	return new Map(
		[...boxes].map(([id, box]) => [
			id,
			{
				x: box.x + box.width / 2 - side / 2,
				y: box.y + box.height / 2 - side / 2,
				width: side,
				height: side,
			},
		]),
	);
}

export function glyphTier(
	cards: ReadonlyMap<string, Box>,
	holes: ReadonlyMap<string, Box>,
	groups: readonly CanvasGroup[],
	{
		side,
		glyph,
		head,
		pad,
		left,
	}: {
		side: number;
		glyph: number;
		head: number;
		pad: number;
		left?: ReadonlyMap<string, number>;
	},
): {
	cards: Map<string, Box>;
	boxes: Map<string, Box>;
	head: number;
	pad: number;
} {
	const grow = side > 0 ? side / glyph : 1;
	const spread = spreadBoxes(new Map([...cards, ...holes]), groups, {
		head,
		pad,
		left,
		grow,
	});
	const drawn = new Map([...spread].filter(([id]) => cards.has(id)));
	const hollow = [...spread].filter(([id]) => !cards.has(id));
	return {
		cards: drawn,
		boxes: new Map([
			...(side > 0 ? glyphBoxes(drawn, side) : drawn),
			...hollow,
		]),
		head: head * grow,
		pad: pad * grow,
	};
}
