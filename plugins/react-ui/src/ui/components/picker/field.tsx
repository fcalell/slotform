import { cn } from "@slotform/ui-core/cn";
import type { Option } from "@slotform/ui-core/descriptors";
import { optionLeading } from "@slotform/ui-core/list-state";
import { useWords } from "@slotform/ui-core/react/words";
import {
	FIELD_GLYPH,
	FIELD_PLACEHOLDER,
	field,
	fieldValue,
} from "@slotform/ui-core/roster/input";
import {
	CHIPS_RUN,
	CHIPS_TRIGGER,
	FIELD_QUIET,
	PICKER_BAR,
	PICKER_EMPTY,
	PICKER_PILL,
	PICKER_PILL_FACE,
} from "@slotform/ui-core/roster/picker";
import { nounOf } from "@slotform/ui-core/rules";
import { type ReactNode, useRef } from "react";
import { Named } from "../../atoms/button/glyph.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import { StatusBase } from "../../atoms/status/base.tsx";
import { Turn } from "../../atoms/turn.tsx";
import { CHIP_LINES } from "../../lib/chip-lines.ts";
import { PAINT_CONTROL_HIDDEN } from "../../lib/paint.tsx";
import { Chip } from "../chip/index.tsx";
import { BOX_DISABLED, BOX_HOVER } from "../input/base.tsx";
import { CHIP_AFTER, type Face, labelled, pressOf, shownOf } from "./body.tsx";

const FIELD_TRIGGER =
	"flex min-w-0 max-w-full items-center text-start focus-visible:outline-offset-(--focus-ring-edge-offset)";
const FIELD_OPEN =
	"in-data-[modality=keyboard]:outline-2 outline-offset-(--focus-ring-edge-offset) outline-ring";
const OPEN_EDGE = "border-accent";
const FIELD_VALUE = "min-w-0 grow truncate";
const SEVERAL_BOX = "flex items-stretch min-w-0";
const SEVERAL_RUN = "flex items-center gap-gap min-w-0";
const WRAPS = "flex-wrap";
const FOLDED = "flex min-w-0 grow items-center";
const FITS = {
	field: {
		face: undefined,
		glyph: FIELD_GLYPH,
		ground: undefined,
		size: "control",
		quiet: false,
		tip: false,
	},
	bar: {
		face: PICKER_BAR,
		glyph: FIELD_GLYPH,
		ground: undefined,
		size: "control",
		quiet: true,
		tip: false,
	},
	pill: {
		face: PICKER_PILL_FACE,
		glyph: undefined,
		ground: PICKER_PILL,
		size: "meta",
		quiet: false,
		tip: true,
	},
} as const;

/** Where a field box stands: `field` under its label, `bar` quiet in a toolbar, `pill` a page's context after its title. Outside the package's exports. */
export type FieldFit = keyof typeof FITS;

const SEVERAL_TRIGGER =
	"flex grow shrink-0 items-center justify-end min-w-target max-w-full text-start";

function FieldValue(props: {
	current: Option<string | null> | undefined;
	hint: string | undefined;
	said: string | undefined;
}) {
	const { current } = props;
	const tone = optionLeading(current).tone;
	return (
		<span
			className={cn(
				fieldValue({ kind: "text" }),
				current?.value === null && PICKER_EMPTY,
				current === undefined && FIELD_PLACEHOLDER,
				FIELD_VALUE,
			)}
		>
			{tone ? (
				<StatusBase tone={tone} label={current?.label} />
			) : (
				(props.said ?? props.hint)
			)}
		</span>
	);
}

/** The chip a chosen option carries after the value. Outside the package's exports. */
export function ValueChip(props: {
	current: Option<string | null> | undefined;
}) {
	const chip = props.current?.chip;
	return chip ? (
		<span className={CHIP_AFTER}>
			<Chip {...chip} />
		</span>
	) : null;
}

/** The field box a pick opens from, of one value or of several as chips: at `bar` it stands quiet while empty and greys its words, at `pill` it is meta-sized and led by `lead`; `fold` folds two chips or more into a count. Outside the package's exports. */
export function FieldTrigger<V extends string | null>(props: {
	face: Face<V>;
	label: string;
	hint: string | undefined;
	fit: FieldFit;
	lead?: ReactNode;
	say?: (option: Option<V>) => string;
	fold?: boolean;
	invalid?: boolean;
	disabled?: boolean;
}) {
	const { face, label, hint, invalid, disabled } = props;
	const fit = FITS[props.fit];
	const nameOf = (shown: string | undefined) =>
		fit.tip ? (shown ?? label) : labelled(label, shown);
	const { open, current, chosen } = face;
	const words = useWords();
	const run = useRef<HTMLDivElement>(null);
	const box = (...laid: (string | false | undefined)[]) =>
		cn(
			field({ state: invalid ? "error" : "rest" }),
			...laid,
			fit.quiet && face.empty && !open && FIELD_QUIET,
			open && FIELD_OPEN,
			open && !invalid && OPEN_EDGE,
			fit.ground ?? (disabled ? BOX_DISABLED : !invalid && BOX_HOVER),
			face.painted && PAINT_CONTROL_HIDDEN,
		);
	if (!face.several) {
		const icon = optionLeading(current).icon;
		const name = nameOf(shownOf(current, hint));
		const button = (
			<button
				{...pressOf(face, name)}
				disabled={disabled}
				className={box(fit.face, fit.glyph, FIELD_TRIGGER)}
			>
				{props.lead}
				{icon ? <Icon name={icon} fit={fit.size} /> : null}
				<FieldValue
					current={current}
					hint={hint}
					said={current && (props.say?.(current) ?? current.label)}
				/>
				<ValueChip current={current} />
				<Turn name="ChevronDown" fit={fit.size} turned={open} by="half" />
			</button>
		);
		return fit.tip ? <Named label={name}>{button}</Named> : button;
	}
	const folded = props.fold === true && chosen.length > 1;
	const count = `${chosen.length} ${nounOf(label)}`;
	const shown = chosen.length === 0 ? (hint ?? words.none) : undefined;
	const named = folded ? count : shown;
	const remove = (option: Option<V>, at: number) => {
		const chips = run.current?.children;
		const near = chips?.[at + 1] ?? chips?.[at - 1];
		const next =
			near?.querySelector("button") ?? face.box.current?.lastElementChild;
		face.pick(option.value);
		if (next instanceof HTMLElement) next.focus();
	};
	return (
		<div
			ref={face.box}
			className={box(fit.glyph, SEVERAL_BOX)}
			inert={face.painted || disabled || undefined}
		>
			{chosen.length > 0 && !folded ? (
				<div
					ref={run}
					className={cn(
						CHIPS_RUN,
						SEVERAL_RUN,
						!props.fold && cn(WRAPS, CHIP_LINES),
					)}
				>
					{chosen.map((option, at) => (
						<Chip
							key={String(option.value)}
							family="neutral"
							label={option.label}
							onRemove={() => remove(option, at)}
						/>
					))}
				</div>
			) : null}
			<button
				{...pressOf(face, nameOf(named))}
				className={cn(CHIPS_TRIGGER, SEVERAL_TRIGGER)}
			>
				{folded ? (
					<span className={cn(FOLDED, CHIPS_RUN)}>
						<Chip family="neutral" label={count} />
					</span>
				) : null}
				{chosen.length === 0 ? (
					<span
						className={cn(
							fieldValue({ kind: "text" }),
							FIELD_PLACEHOLDER,
							FIELD_VALUE,
						)}
					>
						{shown}
					</span>
				) : null}
				<Turn name="ChevronDown" fit="control" turned={open} by="half" />
			</button>
		</div>
	);
}
