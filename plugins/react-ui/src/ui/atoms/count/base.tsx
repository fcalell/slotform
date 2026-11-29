import { cn } from "@slotform/ui-core/cn";
import { COUNT, COUNT_LABEL } from "@slotform/ui-core/roster/count";
import { Decoded } from "../../lib/region.tsx";

const HOLD = "wrap-normal";

/** The number every Count and every Button's count renders. */
export function CountBase(props: {
	value: number | string;
	inAct?: boolean;
	painted?: boolean;
}) {
	return (
		<span
			inert={props.painted || undefined}
			className={cn(props.inAct ? COUNT_LABEL : cn(COUNT, COUNT_LABEL), HOLD)}
		>
			<Decoded
				role="figure"
				painted={props.painted}
				text={String(props.value)}
				of={Number.parseFloat(String(props.value))}
			/>
		</span>
	);
}
