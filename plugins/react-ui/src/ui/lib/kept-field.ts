export interface KeptField {
	index: number;
	start: number | null;
	end: number | null;
}

export type FieldKeeper = { current: KeptField | null };

const RECORDS = ["focusin", "input", "select", "keyup", "pointerup"] as const;
const FIELDS = "button, fieldset, input, object, output, select, textarea";
const BODY = "[data-task]";

const fieldsOf = (body: ParentNode): Element[] =>
	Array.from(body.querySelectorAll(FIELDS));

function caret(target: Element): HTMLInputElement | HTMLTextAreaElement | null {
	return target instanceof HTMLInputElement ||
		target instanceof HTMLTextAreaElement
		? target
		: null;
}

export function keepField(keeper: FieldKeeper, body: HTMLElement | null) {
	if (!body) return;
	const record = (event: Event) => {
		const target = event.target;
		if (!(target instanceof Element)) return;
		const index = fieldsOf(body).indexOf(target);
		if (index < 0) return;
		const field = caret(target);
		keeper.current = {
			index,
			start: field?.selectionStart ?? null,
			end: field?.selectionEnd ?? null,
		};
	};
	const leave = (event: FocusEvent) => {
		const next = event.relatedTarget;
		if (next instanceof Node && !body.contains(next)) keeper.current = null;
	};
	for (const type of RECORDS) body.addEventListener(type, record);
	body.addEventListener("focusout", leave);
	return () => {
		for (const type of RECORDS) body.removeEventListener(type, record);
		body.removeEventListener("focusout", leave);
	};
}

export function keptField(
	keeper: FieldKeeper,
	root: ParentNode | null,
): HTMLElement | null {
	const kept = keeper.current;
	const body = root?.querySelector(BODY);
	const element = kept && body ? fieldsOf(body)[kept.index] : undefined;
	if (!kept || !(element instanceof HTMLElement)) return null;
	const field = caret(element);
	if (field && typeof field.selectionStart === "number" && kept.start !== null)
		field.setSelectionRange(kept.start, kept.end ?? kept.start);
	return element;
}

export function resumeField(keeper: FieldKeeper, root: HTMLElement | null) {
	const active = document.activeElement;
	if (active && active !== document.body && root?.contains(active) !== true)
		return;
	keptField(keeper, root)?.focus();
}
