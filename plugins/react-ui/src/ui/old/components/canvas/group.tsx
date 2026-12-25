import { cn } from "@slotform/ui-core/cn";
import {
	CANVAS_GROUP_HEAD,
	canvasGroup,
} from "@slotform/ui-core/roster/canvas";
import { spacing } from "../../../lib/measure.ts";
import { GROUP_HEAD } from "../../../lib/walk-classes.ts";
import { UNZOOM, UNZOOM_VAR } from "./floor.ts";
import type { Box } from "./geometry.ts";
import { keyboardFocus } from "./hit.ts";
import { FOCUSED, HOVERED } from "./look.ts";
import { inStackRows, type Transform } from "./view.ts";
import { useViewportValue, type Viewport } from "./viewport.ts";

const BOX = "absolute flex flex-col pointer-events-none";
const HEAD_TEXT = "min-w-0 truncate";
const UNZOOMED = "origin-top-left";
const UNZOOMED_STYLE = {
	...UNZOOM,
	width: `calc(100% / var(${UNZOOM_VAR}))`,
};
const CONTROL = "pointer-events-auto text-start";

function headShift(
	box: Box,
	view: Transform,
	below: boolean,
	clear: Clear,
	pane: { width: number; height: number },
): number {
	const pad = spacing("pad");
	const top = box.y * view.k + view.y;
	const band = spacing("control") * (below ? 1 : view.k);
	const stood = inStackRows(top, top + band, pane, clear.stack);
	const past = ((stood ? clear.left : 0) - view.x) / view.k - box.x;
	const most = box.width - (4 * pad) / (below ? view.k : 1);
	const flow = Math.max(0, Math.min(past, most));
	return Math.round(below ? flow * view.k : flow);
}
function headEnd(
	box: Box,
	view: Transform,
	below: boolean,
	pane: number,
	shift: number,
): number {
	const pad = spacing("pad");
	const over =
		((box.x + box.width) * view.k + view.x - pane + spacing("page")) /
		(below ? 1 : view.k);
	const most = (below ? box.width * view.k : box.width) - 4 * pad - shift;
	const flow = Math.max(0, Math.min(over, most));
	return Math.round(flow);
}
interface Clear {
	left: number;
	stack: number;
}

export function GroupBox({
	id,
	head,
	box,
	below,
	clear,
	viewport,
	selected,
	onSelect,
	onFocusVisible,
}: {
	id: string;
	head: string;
	box: Box;
	below: boolean;
	clear: Clear;
	viewport: Viewport;
	selected: boolean;
	onSelect?: (id: string | null) => void;
	onFocusVisible: (id: string) => void;
}) {
	const shift = useViewportValue(viewport, (view) =>
		headShift(box, view, below, clear, viewport.size()),
	);
	const stop = useViewportValue(viewport, (view) =>
		headEnd(box, view, below, viewport.size().width, shift),
	);
	const text = <span className={HEAD_TEXT}>{head}</span>;
	const style = {
		...(below ? UNZOOMED_STYLE : undefined),
		...(shift > 0
			? { paddingInlineStart: `calc(var(--spacing-pad) + ${shift}px)` }
			: undefined),
		...(stop > 0
			? { paddingInlineEnd: `calc(var(--spacing-pad) + ${stop}px)` }
			: undefined),
	};
	const classes = cn(CANVAS_GROUP_HEAD, GROUP_HEAD, below && UNZOOMED);
	return (
		<div
			data-group={id}
			className={cn(
				canvasGroup({ state: selected ? "selected" : "rest" }),
				BOX,
			)}
			style={{
				left: box.x,
				top: box.y,
				width: box.width,
				height: box.height,
			}}
		>
			{onSelect && head ? (
				<button
					type="button"
					aria-current={selected || undefined}
					onClick={() => onSelect(id)}
					onFocus={keyboardFocus(id, onFocusVisible)}
					style={style}
					className={cn(classes, CONTROL, HOVERED, FOCUSED)}
				>
					{text}
				</button>
			) : (
				<div style={style} className={classes}>
					{text}
				</div>
			)}
		</div>
	);
}
