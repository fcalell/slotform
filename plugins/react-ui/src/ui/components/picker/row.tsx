import { cn } from "@slotform/ui-core/cn";
import { optionLeading } from "@slotform/ui-core/list-state";
import { useWords } from "@slotform/ui-core/react/words";
import { FIELD_PLACEHOLDER } from "@slotform/ui-core/roster/input";
import {
	ITEM_PILL,
	ITEM_PILL_ACT,
	ITEM_PILL_GLYPH,
} from "@slotform/ui-core/roster/item-header";
import {
	ITEM_PILL_HIT,
	ITEM_PILL_STATE_ACT,
	PICKER_BAR,
	PICKER_VALUE,
	WORD_ACT,
} from "@slotform/ui-core/roster/picker";
import { PRESS_WASH, text } from "@slotform/ui-core/roster/shared";
import { STATE_CHIP_LABEL, stateChip } from "@slotform/ui-core/roster/status";
import { Icon } from "../../atoms/icon/index.tsx";
import { StatusDot } from "../../atoms/status/dot.tsx";
import { Turn } from "../../atoms/turn.tsx";
import { PAINT_CONTROL_HIDDEN } from "../../lib/paint.tsx";
import { type Face, labelled, pressOf, shownOf } from "./body.tsx";
import { ValueChip } from "./field.tsx";

const ROW_TRIGGER = cn(
	"relative inline-flex min-w-0 min-h-control max-w-[calc(100%+var(--spacing-gap))] self-center items-center -me-gap",
	PRESS_WASH,
);
const ROW_OPEN = "bg-wash-press text-ink-body";
const ROW_VALUE = "truncate";
const PILL_BOX = "inline-flex items-center min-w-0 max-w-full";
const PILL_VALUE = "truncate text-ink-body";
const PILL_STATE_VALUE = "truncate";
const PILL_CHEVRON = "flex shrink-0";
const PILL_OPEN = "bg-wash-press";
const PILL_STATE_OPEN = "border-current";

/** A row's value that opens its pick, at meta size by the row's end; a status-led value, or a record's fact (`fact`: the pill's hit box and what its host adds to the pill), stands as a caption pill. Outside the package's exports. */
export function RowTrigger<V extends string | null>(props: {
	face: Face<V>;
	label: string;
	placeholder?: string;
	fact?: { hit: string; look: string };
}) {
	const { face, fact } = props;
	const { current, open } = face;
	const words = useWords();
	const hint = props.placeholder ?? words.choose;
	const leads = optionLeading(current);
	const tone = leads.tone;
	const press = pressOf(face, labelled(props.label, shownOf(current, hint)));
	const icon = leads.icon ? <Icon name={leads.icon} fit="meta" /> : null;
	const chevron = (
		<Turn name="ChevronDown" fit="meta" turned={open} by="half" />
	);
	if (!fact && !tone)
		return (
			<button
				{...press}
				className={cn(
					WORD_ACT,
					PICKER_BAR,
					ROW_TRIGGER,
					open && ROW_OPEN,
					face.painted && PAINT_CONTROL_HIDDEN,
				)}
			>
				{icon}
				<span
					className={cn(
						PICKER_VALUE,
						ROW_VALUE,
						current === undefined && FIELD_PLACEHOLDER,
					)}
				>
					{current?.label ?? hint}
				</span>
				<ValueChip current={current} />
				{chevron}
			</button>
		);
	const chip = tone
		? cn(stateChip({ tone }), ITEM_PILL_STATE_ACT, open && PILL_STATE_OPEN)
		: cn(ITEM_PILL, ITEM_PILL_ACT, open && PILL_OPEN);
	const value = tone
		? cn(STATE_CHIP_LABEL, PILL_STATE_VALUE)
		: cn(PILL_VALUE, current === undefined && FIELD_PLACEHOLDER);
	return (
		<button {...press} className={cn(fact?.hit ?? ITEM_PILL_HIT, PILL_BOX)}>
			<span
				className={cn(
					text({ role: "caption" }),
					chip,
					fact?.look,
					PILL_BOX,
					face.painted && PAINT_CONTROL_HIDDEN,
				)}
			>
				{tone ? <StatusDot tone={tone} /> : null}
				{icon}
				<span className={value}>{current?.label ?? hint}</span>
				<span className={tone ? PILL_CHEVRON : ITEM_PILL_GLYPH}>{chevron}</span>
			</span>
		</button>
	);
}
