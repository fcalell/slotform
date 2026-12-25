import { afterRun } from "@slotform/ui-core/acts";
import {
	type ConfirmEntry,
	dismissConfirmation,
	useConfirmations,
} from "@slotform/ui-core/react/confirm";
import { useWords } from "@slotform/ui-core/react/words";
import { useState } from "react";
import { FieldAround } from "../form-field/index.tsx";
import { Input } from "../input/index.tsx";
import { SheetBase } from "./base.tsx";

function ConfirmSheet(props: {
	entry: ConfirmEntry;
	open: boolean;
	onDone: () => void;
}) {
	const { entry, open, onDone } = props;
	const [typed, setTyped] = useState("");
	const [decision, setDecision] = useState(entry.id);
	if (decision !== entry.id) {
		setDecision(entry.id);
		setTyped("");
	}
	const { act } = entry;
	const run = () =>
		afterRun(act.onAct, (failed) => {
			if (!failed) onDone();
		});
	const safe = act.destructive === true;
	const words = useWords();
	const name = entry.confirmName;
	const blocked = name && typed !== name.value ? name.blocked : undefined;
	return (
		<SheetBase
			centred
			open={open}
			onClose={onDone}
			title={entry.title}
			description={entry.sentence}
			acts={[
				{
					key: "cancel",
					label: entry.cancel ?? words.cancel,
					primary: safe || undefined,
					onAct: onDone,
				},
				{
					key: "act",
					label: act.label,
					destructive: act.destructive,
					primary: safe ? undefined : true,
					blocked,
					onAct: run,
				},
			]}
		>
			{name ? (
				<FieldAround field={{ label: name.label }}>
					<Input label={name.label} value={typed} onChange={setTyped} />
				</FieldAround>
			) : null}
		</SheetBase>
	);
}

/** The first queued decision (queued by `confirm` and `ask`, `@slotform/ui-core/react/confirm`); the last one stays drawn while its sheet closes. */
export function Confirmations() {
	const current = useConfirmations()[0];
	const [last, setLast] = useState(current);
	if (current && current !== last) setLast(current);
	const shown = current ?? last;
	if (!shown) return null;
	return (
		<ConfirmSheet
			entry={shown}
			open={current !== undefined}
			onDone={() => dismissConfirmation(shown.id)}
		/>
	);
}
