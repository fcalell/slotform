import { use } from "react";
import { UiLocale } from "../../lib/locale.ts";
import { ButtonText } from "../button/index.tsx";
import { Icon } from "../icon/index.tsx";
import { Working } from "../progress/index.tsx";
import { ControlRow, Row } from "../row/index.tsx";

/** The row that stands while the person proves who they are, or after they did not. */
export function Prove({
	state,
	by = "here",
	line: givenLine,
	kept: givenKept,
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
	const { labels } = use(UiLocale);
	const line = givenLine ?? labels.proveIdentity;
	const kept = givenKept ?? labels.unchanged;
	if (state === "failed")
		return (
			<ControlRow
				icon={<Icon name="TriangleAlert" tone="failed" />}
				title={labels.notConfirmed}
				line={kept}
			>
				<ButtonText label={labels.tryAgain} onAct={onAgain} />
			</ControlRow>
		);
	return by === "phone" ? (
		<Row icon={<Working />} title={labels.confirmOnPhone} line={line} />
	) : (
		<Row
			icon={<Icon name="Fingerprint" tone="live" />}
			title={labels.confirmIdentity}
			line={line}
		/>
	);
}
