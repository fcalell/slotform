import type { Offered } from "@slotform/ui-core/acts";
import { cn } from "@slotform/ui-core/cn";
import type { IconLinkAct } from "@slotform/ui-core/descriptors";
import { LIST_BAND } from "@slotform/ui-core/roster/section";
import { text } from "@slotform/ui-core/roster/shared";
import { textStrong } from "@slotform/ui-core/roster/text";
import type { IconAct } from "../../../lib/act.ts";
import { CountBase } from "../../atoms/count/base.tsx";
import { RowAct } from "../row/acts.tsx";

const BAND = "flex items-center after:hidden";
const NAME = "flex items-center min-w-0 grow gap-gap";
const LABEL = "truncate min-w-0";

/** A band: its label, the count of its rows (none when it has none) and its act. Outside the package's exports; the Section draws it. */
export function BandHead(props: {
	label: string;
	count: number;
	act?: Offered<IconAct | IconLinkAct>;
}) {
	const { act } = props;
	return (
		<div className={cn(LIST_BAND, BAND)}>
			<span className={NAME}>
				<span
					className={cn(
						text({ role: "body" }),
						textStrong({ role: "body" }),
						LABEL,
					)}
				>
					{props.label}
				</span>
				{props.count > 0 ? <CountBase value={props.count} /> : null}
			</span>
			{act ? <RowAct act={act} /> : null}
		</div>
	);
}
