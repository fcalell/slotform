import { Input as Control } from "@base-ui/react/input";
import { cn } from "@slotform/ui-core/cn";
import type { Draft } from "@slotform/ui-core/react/acts";
import { FieldDisabled } from "@slotform/ui-core/react/field";
import { useWords } from "@slotform/ui-core/react/words";
import {
	FIELD_GLYPH,
	FIELD_UNIT,
	type FieldKind,
	field,
	fieldValue,
} from "@slotform/ui-core/roster/input";
import { FIGURES } from "@slotform/ui-core/roster/shared";
import type { KeyboardEvent, MouseEvent } from "react";
import { IconButtonBase } from "../../atoms/button/glyph.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import { useAct, useHeldDraft } from "../../lib/act.ts";
import { caretAtEnd } from "../../lib/caret.ts";
import { useCommit } from "../../lib/commit.ts";
import type { CellFit, InlineFit } from "../../lib/field.ts";
import { BOX_FOCUS, useModality } from "../../lib/modality.ts";
import { PAINT_CONTROL_HIDDEN } from "../../lib/paint.tsx";
import type { InputKind, TextInputProps } from "./index.tsx";

export const BOX = "flex items-center";
const FOCUS_EDGE = "has-focus-visible:border-accent";
export const BOX_HOVER = `not-has-focus-visible:hover:border-edge-hover ${FOCUS_EDGE}`;
export const BOX_HOVER_VALUE = `not-has-[button:hover]:not-has-focus-visible:hover:border-edge-hover ${FOCUS_EDGE}`;
export const BOX_DISABLED = "bg-fill-disabled text-ink-disabled";
const VALUE =
	"min-w-0 grow self-stretch -my-hairline truncate outline-none placeholder:text-ink-meta disabled:text-ink-disabled";
const WRAPPED =
	"block min-w-0 grow self-stretch -my-hairline resize-none field-sizing-content py-[calc((var(--spacing-control)-1lh)/2)] wrap-anywhere outline-none placeholder:text-ink-meta disabled:text-ink-disabled";
const SEARCH_BOX = "grow";
const CELL_NUMBER = "text-end";
const UNIT = "shrink-0 truncate";
const UNIT_DISABLED = "text-ink-disabled";

function focusValue(event: MouseEvent<HTMLDivElement>) {
	if (
		event.target instanceof Element &&
		event.target.closest("input, textarea, button")
	)
		return;
	event.preventDefault();
	event.currentTarget.querySelector<HTMLElement>("input, textarea")?.focus();
}

const TYPES: Record<InputKind, string> = {
	text: "text",
	search: "text",
	secret: "password",
	source: "text",
	number: "text",
	email: "email",
	date: "date",
};

const SURFACE: Record<InputKind, FieldKind> = {
	text: "text",
	search: "search",
	secret: "text",
	source: "code",
	number: "text",
	email: "text",
	date: "text",
};

/** The field box every Input renders, on the `draft` its host holds: a field hosts the draft of its input and draws a rejection in its own line. */
export function InputBase({
	draft,
	kind,
	onChange,
	onCommit,
	placeholder,
	unit,
	act,
	autoFocus,
	cell,
	inline,
	named,
	painted: given,
}: Omit<TextInputProps, "value"> & {
	draft: Draft<string>;
	cell?: CellFit;
	inline?: InlineFit;
	named?: string;
	painted?: boolean;
}) {
	useModality();
	const acting = useAct("toast");
	const ended = draft.ended;
	const painted = given || (draft.painted && !ended);
	const shown = painted || ended ? "" : (draft.value ?? "");
	const which = kind ?? "text";
	const wraps = which === "source" && !cell && !inline;
	const edit = (next: string) => {
		const one = wraps ? next.replace(/\r?\n/g, " ") : next;
		draft.change(one);
		if (!ended) onChange(one);
	};
	const save =
		onCommit && ((next: string) => draft.change(next, () => onCommit(next)));
	const words = useWords();
	const surface = SURFACE[which];
	const search = which === "search";
	const commit = useCommit(shown, edit, save, true);
	const keys = (event: KeyboardEvent<HTMLElement>) => {
		commit.onKeyDown(event);
		if (event.key !== "Enter") return;
		if (wraps && !act) {
			event.preventDefault();
			(event.currentTarget as HTMLTextAreaElement).form?.requestSubmit();
			return;
		}
		if (!act || which === "secret") return;
		event.preventDefault();
		if (act.blocked === undefined && !acting.holds) acting.attempt(true, act);
	};
	return (
		<Control
			value={shown}
			onValueChange={edit}
			onFocus={commit.onFocus}
			onBlur={commit.onBlur}
			onKeyDown={keys}
			type={wraps ? undefined : TYPES[which]}
			inputMode={which === "number" ? "decimal" : undefined}
			autoComplete={which === "email" ? "email" : undefined}
			autoCapitalize={which === "text" ? undefined : "off"}
			spellCheck={which === "text" ? undefined : false}
			placeholder={placeholder ?? (search ? words.search : undefined)}
			aria-label={
				cell?.label ??
				inline?.label ??
				named ??
				(search ? words.search : undefined)
			}
			tabIndex={cell ? -1 : undefined}
			autoFocus={autoFocus ?? (cell?.starts || inline?.focus)}
			ref={autoFocus ? caretAtEnd : undefined}
			render={(control, state) => (
				// biome-ignore lint/a11y/noStaticElementInteractions: a press forwards focus to the input, which the keyboard reaches itself
				<div
					onMouseDown={focusValue}
					aria-disabled={state.disabled || ended || undefined}
					inert={painted || undefined}
					className={cn(
						field({
							trailing: act ? "act" : "none",
							state: state.valid === false ? "error" : "rest",
						}),
						FIELD_GLYPH,
						BOX,
						BOX_FOCUS,
						search && SEARCH_BOX,
						state.disabled
							? BOX_DISABLED
							: state.valid !== false && BOX_HOVER_VALUE,
						painted && PAINT_CONTROL_HIDDEN,
					)}
				>
					{search ? <Icon name="Search" fit="control" /> : null}
					{wraps ? (
						<textarea
							{...control}
							rows={1}
							className={cn(fieldValue({ kind: surface }), WRAPPED)}
						/>
					) : (
						<input
							{...control}
							className={cn(
								fieldValue({ kind: surface }),
								cell && which === "number" && FIGURES,
								VALUE,
								cell && which === "number" && CELL_NUMBER,
							)}
						/>
					)}
					{which === "number" && unit ? (
						<span
							className={cn(FIELD_UNIT, UNIT, state.disabled && UNIT_DISABLED)}
						>
							{unit}
						</span>
					) : null}
					{act ? (
						<FieldDisabled value={state.disabled}>
							<IconButtonBase
								icon={act.icon}
								fit="field"
								label={act.label}
								destructive={act.destructive}
								disabled={act.blocked !== undefined}
								pending={acting.pending !== undefined}
								onClick={() => acting.attempt(true, act)}
							/>
						</FieldDisabled>
					) : null}
				</div>
			)}
		/>
	);
}

/** An Input that holds its own draft, as a bare one, a cell and a rule's term do; a rejection toasts. Outside the package's exports. */
export function HeldInput({
	value,
	...rest
}: TextInputProps & {
	cell?: CellFit;
	inline?: InlineFit;
	named?: string;
	painted?: boolean;
}) {
	return <InputBase draft={useHeldDraft(value)} {...rest} />;
}
