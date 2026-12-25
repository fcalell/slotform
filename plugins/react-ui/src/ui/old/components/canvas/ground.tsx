import { cn } from "@slotform/ui-core/cn";
import { CANVAS_GROUND, canvasNode } from "@slotform/ui-core/roster/canvas";
import { useId } from "react";
import { Painted } from "../../../lib/paint.tsx";
import { IconBase } from "../../atoms/icon/index.tsx";
import { PITCH } from "./view.ts";
import { DOT } from "./viewport.ts";

const REGION =
	"[--canvas-zoom-space:calc(var(--spacing-control)+2*var(--spacing-hairline)+var(--spacing-gap))] @container/canvas relative flex flex-col grow min-h-0 page-max-tablet:min-h-1/2 min-w-0 overflow-clip touch-none in-[[data-page]]:-mx-page in-[[data-page]]:-mb-page in-[[data-page]]:first:-mt-page in-[[data-page]]:not-first:border-t in-[[data-page]]:not-first:border-edge";
const GRID = "absolute inset-0 size-full text-grid";

const WAITING =
	"absolute inset-0 flex flex-col items-center justify-center ps-[calc(var(--spacing-page)+var(--canvas-zoom-space))] pe-page";
const WAITING_NODE = "flex shrink-0 items-center max-w-full";
const WAITING_TEXT = "flex flex-col flex-auto min-w-0";
const WAITING_OVERLINE = "truncate text-caption leading-caption";
const WAITING_TITLE = "truncate text-old-body leading-old-body font-medium";
const WAITING_LINE = "truncate text-meta leading-meta";
const WAITING_NODES = 3;

/** The region a canvas stands in, loaded or waiting. */
export const GROUND = cn(CANVAS_GROUND, REGION);

export function Grid() {
	const id = useId();
	return (
		<svg aria-hidden="true" data-ground className={GRID}>
			<defs>
				<pattern
					id={id}
					data-grid
					patternUnits="userSpaceOnUse"
					width={PITCH}
					height={PITCH}
				>
					<circle
						fill="currentColor"
						cx={PITCH / 2 + 0.5}
						cy={PITCH / 2 + 0.5}
						r={DOT}
					/>
				</pattern>
			</defs>
			<rect width="100%" height="100%" fill={`url(#${id})`} />
		</svg>
	);
}

/** The nodes a waiting canvas stands: the loaded card's parts painted, at the node's measure. */
export function PaintedNodes() {
	return (
		<div aria-hidden="true" className={cn(WAITING, "gap-section")}>
			{Array.from({ length: WAITING_NODES }, (_, at) => (
				<div
					key={at}
					className={cn(canvasNode({ role: "step" }), WAITING_NODE)}
				>
					<IconBase name="Circle" fit="meta" stroke="line" painted />
					<span className={WAITING_TEXT}>
						<span className={WAITING_OVERLINE}>
							<Painted role="word" at={at} />
						</span>
						<span className={WAITING_TITLE}>
							<Painted role="name" at={at} />
						</span>
						<span className={WAITING_LINE}>
							<Painted role="phrase" at={at} />
						</span>
					</span>
				</div>
			))}
		</div>
	);
}
