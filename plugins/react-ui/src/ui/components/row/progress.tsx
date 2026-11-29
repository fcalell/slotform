import { cn } from "@slotform/ui-core/cn";
import { levelOf } from "@slotform/ui-core/list-state";
import { ROW_PROGRESS } from "@slotform/ui-core/roster/row";
import { METER_TRACK, meterFill } from "@slotform/ui-core/roster/stats";
import type { VarStyle } from "../../lib/style.ts";

/** A row's progress: a running task's `value` of its `max` as the meter's bar along the row's foot, at the text column's start, a badge gap under the facts. */
export function RowProgress(props: {
	value: number;
	max: number;
	name: string;
}) {
	const { value, max, name } = props;
	if (!(max > 0)) return null;
	const share = Math.min(Math.max(value / max, 0), 1);
	const fill: VarStyle = { "--fill": share };
	return (
		<div className={ROW_PROGRESS}>
			<div
				role="progressbar"
				aria-label={name}
				aria-valuemin={0}
				aria-valuemax={max}
				aria-valuenow={Math.min(Math.max(value, 0), max)}
				className={cn(METER_TRACK, "pointer-events-none")}
			>
				<div
					className={meterFill({ level: levelOf(share, undefined, true) })}
					style={fill}
				/>
			</div>
		</div>
	);
}
