import { cn } from "@slotform/ui-core/cn";
import type { Runs } from "@slotform/ui-core/descriptors";
import type { SecretModel } from "@slotform/ui-core/react/form";
import { useWords } from "@slotform/ui-core/react/words";
import { field, fieldValue } from "@slotform/ui-core/roster/input";
import { text } from "@slotform/ui-core/roster/shared";
import { partText } from "@slotform/ui-core/runs";
import { useCallback, useLayoutEffect, useRef } from "react";
import { Button } from "../button/index.tsx";
import type { FieldFacts } from "../form-field/index.tsx";

const LINE = "flex min-w-0 grow items-center gap-gap";
const SAID = "min-w-0 grow truncate";
const BOX =
	"flex items-center min-w-0 w-full focus-within:focus-ring-inside has-disabled:text-ink-disabled";
const VALUE = "min-w-0 grow bg-transparent outline-none";

/** What a secret field draws. What is typed stays in the box and in the form's one-use reference: no state, attribute, label or line ever holds it. */
export function SecretControl(props: {
	model: SecretModel;
	field: FieldFacts;
	opens: boolean;
}) {
	const { model, field: facts } = props;
	const words = useWords();
	const { saved } = model;
	const { label } = facts;
	if (saved && !saved.replacing)
		return (
			<div className={LINE}>
				<span className={cn(text({ role: "meta" }), SAID)}>
					{words.savedSecret}
				</span>
				<Button act="quiet" label={words.replace} onAct={saved.replace} />
				{saved.remove ? (
					<Button
						act="quiet"
						label={words.remove}
						confirm={{
							title: `${words.remove} ${label}`,
							sentence: words.removeSecret,
						}}
						done={words.removed}
						onAct={saved.remove}
					/>
				) : null}
			</div>
		);
	return <SecretBox {...props} opens={props.opens || saved !== undefined} />;
}

function SecretBox(props: {
	model: SecretModel;
	field: FieldFacts;
	opens: boolean;
}) {
	const { model, field: facts, opens } = props;
	const { filled } = model;
	const box = useRef<HTMLInputElement | null>(null);
	const typed = useRef(model.typed);
	const placed = useCallback(
		(node: HTMLInputElement | null) => {
			box.current = node;
			if (!node) return;
			node.value = typed.current();
			if (opens) node.focus();
		},
		[opens],
	);
	useLayoutEffect(() => {
		typed.current = model.typed;
		if (!filled && box.current) box.current.value = "";
	});
	const said =
		facts.error === undefined
			? facts.description
			: partText(facts.error as string | Runs);
	return (
		<div
			className={cn(
				field({ trailing: "none", state: facts.error ? "error" : "rest" }),
				BOX,
			)}
		>
			<input
				ref={placed}
				type="password"
				autoComplete="off"
				autoCapitalize="off"
				spellCheck={false}
				disabled={facts.disabled}
				aria-label={facts.label}
				aria-invalid={facts.error !== undefined || undefined}
				aria-description={said}
				onChange={(event) => model.type(event.currentTarget.value)}
				onBlur={() => void model.commit?.()}
				onKeyDown={(event) => {
					if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
					if (!model.commit) return;
					event.preventDefault();
					void model.commit();
				}}
				className={cn(fieldValue({ kind: "text" }), VALUE)}
			/>
		</div>
	);
}
