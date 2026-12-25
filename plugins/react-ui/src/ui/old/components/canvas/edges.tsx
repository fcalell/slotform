import { cn } from "@slotform/ui-core/cn";
import type { CanvasEdge } from "@slotform/ui-core/descriptors";
import { PATH_TONE } from "@slotform/ui-core/roster/canvas";
import { useId } from "react";
import {
	ARROW,
	ARROW_REF,
	type Box,
	crisp,
	type Route,
	roundedPath,
} from "./geometry.ts";
import { type EdgeChoice, EdgeLabel } from "./label.tsx";
import type { EdgeTone } from "./look.ts";

export const SVG = "absolute left-0 top-0 overflow-visible pointer-events-none";
const INK = "text-edge-strong";
const DIM = "text-grid";
const HANDOFF_DASH = "4 4";

export function Stroke({
	path,
	dashed,
	tone = "rest",
	edge,
}: {
	path: string;
	dashed: boolean;
	tone?: EdgeTone;
	edge?: string;
}) {
	const marker = useId();
	return (
		<g
			data-edge={edge}
			className={cn(tone === "dimmed" ? DIM : INK, PATH_TONE)}
		>
			<marker
				id={marker}
				markerWidth={ARROW}
				markerHeight={ARROW}
				refX={ARROW_REF}
				refY={ARROW / 2}
				orient="auto"
			>
				<path
					d={`M0 0 L${ARROW} ${ARROW / 2} L0 ${ARROW} Z`}
					fill="currentColor"
				/>
			</marker>
			<path
				d={path}
				fill="none"
				stroke="currentColor"
				strokeDasharray={dashed ? HANDOFF_DASH : undefined}
				markerEnd={`url(#${marker})`}
			/>
		</g>
	);
}

export function EdgeLayer({
	edges,
	routes,
	tones,
	radius,
	below,
	choose,
}: {
	edges: readonly CanvasEdge[];
	routes: ReadonlyMap<string, Route>;
	tones: ReadonlyMap<string, EdgeTone>;
	radius: number;
	below: boolean;
	choose?: (edge: CanvasEdge, at: Box) => EdgeChoice;
}) {
	return (
		<>
			<svg aria-hidden="true" className={SVG}>
				{edges.map((edge) => {
					const route = routes.get(edge.id);
					return route ? (
						<Stroke
							key={edge.id}
							edge={edge.id}
							path={roundedPath(crisp(route.points), radius)}
							dashed={edge.handoff ?? false}
							tone={tones.get(edge.id) ?? "rest"}
						/>
					) : null;
				})}
			</svg>
			{edges.map((edge) => {
				const at = routes.get(edge.id)?.label;
				return at ? (
					<EdgeLabel
						key={edge.id}
						label={edge.label}
						handoff={edge.handoff ?? false}
						tone={tones.get(edge.id) ?? "rest"}
						at={at}
						below={below}
						choice={choose?.(edge, at)}
						handle={choose !== undefined}
					/>
				) : null;
			})}
		</>
	);
}
