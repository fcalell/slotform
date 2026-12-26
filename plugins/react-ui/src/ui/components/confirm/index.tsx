import { TextButton } from "../button/index.tsx";
import { Icon } from "../icon/index.tsx";
import { Working } from "../progress/index.tsx";
import { ControlRow, Row } from "../row/index.tsx";

/** The row that stands while the person proves who they are, or after they did not. */
export function Prove({
	state,
	by = "here",
	line = "With the fingerprint or the password of this device.",
	kept = "Nothing was changed.",
	onAgain,
}: {
	state: "asking" | "failed";
	/** Where the question shows: on this device, or on the phone. */
	by?: "here" | "phone";
	/** Why it is asked, or what to do on the phone. */
	line?: string;
	/** What stayed as it was when it failed. */
	kept?: string;
	onAgain: () => unknown;
}) {
	if (state === "failed")
		return (
			<ControlRow
				icon={<Icon name="TriangleAlert" tone="failed" />}
				title="Not confirmed"
				line={kept}
			>
				<TextButton label="Try again" onAct={onAgain} />
			</ControlRow>
		);
	return by === "phone" ? (
		<Row icon={<Working />} title="Confirm on your phone" line={line} />
	) : (
		<Row
			icon={<Icon name="Fingerprint" tone="live" />}
			title="Confirm that it is you"
			line={line}
		/>
	);
}
