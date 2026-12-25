import { cn } from "@slotform/ui-core/cn";
import { STATUS_SPINNER, statusDot } from "@slotform/ui-core/roster/status";
import type { Tone } from "@slotform/ui-core/tokens";
import { PAINT_BOX } from "../../../lib/paint.tsx";
import { Swap } from "../../../lib/swap.tsx";
import { Spinner } from "../spinner/index.tsx";

const DOT = "shrink-0";
const SPIN = "flex shrink-0";

/** A status's mark alone (its dot, or a `Spinner` in the accent ink while `running`): beside its word in a `Status`, named by `label` as a list row's leading, or leading a status pick's option. */
export function StatusDot(props: {
	tone: Tone;
	label?: string;
	painted?: boolean;
}) {
	const { tone, label } = props;
	if (props.painted)
		return (
			<span
				aria-hidden
				className={cn(statusDot({ tone: "done" }), DOT, PAINT_BOX)}
			/>
		);
	const running = tone === "running";
	const drawn = running
		? cn(STATUS_SPINNER, SPIN)
		: cn(statusDot({ tone }), DOT);
	const mark = running ? <Spinner /> : null;
	return (
		<Swap id={tone} scale>
			{label ? (
				<span role="img" aria-label={label} className={drawn}>
					{mark}
				</span>
			) : (
				<span aria-hidden className={drawn}>
					{mark}
				</span>
			)}
		</Swap>
	);
}
