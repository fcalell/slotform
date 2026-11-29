import { Checkbox as Base } from "@base-ui/react/checkbox";
import { cn } from "@slotform/ui-core/cn";
import { STATES } from "@slotform/ui-core/controls";
import type { Datum } from "@slotform/ui-core/read";
import { ANSWER } from "@slotform/ui-core/roster/shared";
import { CHECKBOX_MARK, checkbox } from "@slotform/ui-core/roster/switch";
import { ICON_STROKE } from "@slotform/ui-core/tokens";
import { Check, type IconNode, Minus } from "lucide";
import { createElement } from "react";
import { useHeldDraft } from "../../lib/act.ts";
import type { LabelFit } from "../../lib/field.ts";
import { PAINT_CONTROL } from "../../lib/paint.tsx";

interface CheckboxProps {
	checked: Datum<boolean | "mixed">;
	onChange: (checked: boolean) => unknown;
	label: string;
}

const HIT =
	"group/toggle flex shrink-0 items-center justify-center size-target outline-none";
const IN_LABEL =
	"group/toggle flex shrink-0 items-center justify-center outline-none";
const RING =
	"in-data-[modality=keyboard]:group-focus-visible/toggle:outline-2 group-focus-visible/toggle:outline-offset-2 group-focus-visible/toggle:outline-ring";
const UNCHECKED =
	"relative inline-flex shrink-0 items-center justify-center overflow-hidden group-data-disabled/toggle:border-edge group-data-disabled/toggle:bg-fill-disabled";
const FILLED =
	"relative inline-flex shrink-0 items-center justify-center overflow-hidden group-hover/toggle:bg-toggle-on-hover group-active/toggle:bg-toggle-on-hover group-data-disabled/toggle:bg-fill-disabled";
const WASH = `absolute inset-0 ${ANSWER} group-not-data-disabled/toggle:group-hover/toggle:bg-wash-hover group-not-data-disabled/toggle:group-active/toggle:bg-wash-press`;
const MARK = "relative flex data-disabled:text-ink-disabled";
const GLYPH = "w-full";
const CHECKED = "in-data-indeterminate:opacity-0";
const MIXED = "absolute inset-0 opacity-0 in-data-indeterminate:opacity-100";

/** The tick box every selection renders, holding its own draft, as a row's and a cell's do; a rejection toasts. */
export function HeldCheckbox({
	checked,
	onChange,
	label,
	target,
	tabIndex,
	painted: given,
}: CheckboxProps & {
	target?: LabelFit;
	/** `-1` where the box's host holds the tab stop (a tree's row, a `Table` cell the grid's cursor reaches); absent, it keeps Base UI's own. */
	tabIndex?: -1;
	painted?: boolean;
}) {
	const draft = useHeldDraft(checked);
	const ended = draft.ended;
	const painted = given || (draft.painted && !ended);
	const absent = painted || ended;
	const value = draft.value;
	const state = STATES[absent ? "false" : (`${value}` as const)];
	return (
		<Base.Root
			nativeButton
			render={<button type="button" />}
			checked={!absent && value === true}
			indeterminate={!absent && value === "mixed"}
			inert={painted || undefined}
			aria-disabled={ended || undefined}
			onCheckedChange={(next) => {
				draft.change(next, () => onChange(next));
			}}
			aria-label={label}
			aria-labelledby={target?.labelledBy}
			{...(tabIndex === -1 ? { tabIndex: -1 } : {})}
			className={target ? IN_LABEL : HIT}
		>
			<span
				className={cn(
					checkbox({ state }),
					state === "unchecked" ? UNCHECKED : FILLED,
					RING,
					painted && PAINT_CONTROL,
				)}
			>
				{state === "unchecked" ? <span className={WASH} /> : null}
				<Base.Indicator className={cn(CHECKBOX_MARK, MARK)}>
					<Mark node={Check} look={cn(ANSWER, CHECKED)} />
					<Mark node={Minus} look={cn(ANSWER, MIXED)} />
				</Base.Indicator>
			</span>
		</Base.Root>
	);
}

function Mark({ node, look }: { node: IconNode; look: string }) {
	return (
		<svg
			className={cn(GLYPH, look)}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={ICON_STROKE.mark}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			{node.map(([tag, attrs], index) =>
				createElement(tag, { key: index, ...attrs }),
			)}
		</svg>
	);
}
