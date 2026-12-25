import type { CanvasPoint } from "@slotform/ui-core/descriptors";
import { Stroke, SVG } from "./edges.tsx";
import { type Box, bendRoute, cleanPoints, roundedPath } from "./geometry.ts";

export function ConnectionLine({
	from,
	to,
	pair,
}: {
	from: Box;
	to: CanvasPoint;
	pair: number;
}) {
	const source = { x: from.x + from.width / 2, y: from.y + from.height };
	return (
		<svg aria-hidden="true" data-link className={SVG}>
			<Stroke
				path={roundedPath(cleanPoints(bendRoute(source, to, pair)), pair)}
				dashed={false}
			/>
		</svg>
	);
}
