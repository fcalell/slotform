import { Checkbox } from "@ui-sdk/react/checkbox";
import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
	createCollapsibleController,
} from "@ui-sdk/react/collapsible";
import { Radio, RadioGroup as Radios } from "@ui-sdk/react/radio";
import { type ReactNode, type Ref, use, useId, useState } from "react";
import { useHeld } from "../../lib/act.ts";
import type { Intent } from "../../lib/links.ts";
import { UiLocale } from "../../lib/locale.ts";
import { Follow } from "../../lib/navigate.ts";
import { ActionsInline } from "../button/index.tsx";
import { Icon, type Leading, leadingOf } from "../icon/index.tsx";

import { Body, LINE, ROW, Slot, TELLS, WEIGHTS } from "./body.tsx";

export { Slot };
/** How much a row says: something to do now, a thing to open, or something that can wait. */
export type Weight = keyof typeof WEIGHTS;

/** What a fact means: it presses, it went well, or it went wrong. */
export type Tell = keyof typeof TELLS;

/** Rows and related content under an optional quiet title. */
export function Group({
	title,
	note,
	action,
	lead,
	children,
}: {
	title?: string;
	/** One or two sentences about the whole group, before its first row. A sentence about one row is the `line` of that row. */
	lead?: string;
	/** A few words at the end of the title's line. */
	note?: string;
	/** A text button at the end of the title's line. */
	action?: ReactNode;
	children: ReactNode;
}) {
	return (
		<section className="row-group frame-flow empty:hidden">
			{title && (
				<div
					data-group-heading
					className="mb-0.5 flex justify-between text-ink-3 text-small"
				>
					<h2>{title}</h2>
					{note && <span>{note}</span>}
					{action && (
						<span className="-my-3 flex @min-[900px]/app:-my-2">{action}</span>
					)}
				</div>
			)}
			{lead && (
				<p
					data-group-lead
					className="mb-1 max-w-[62ch] text-pretty text-ink-2 text-small"
				>
					{lead}
				</p>
			)}
			{children}
		</section>
	);
}

/** A part of a text: where it starts, and how long it is. */
export interface Place {
	at: number;
	length: number;
}

/** Says which parts of a text a search found, in their order and apart from each other. */
export type Places = (text: string) => readonly Place[];

export interface RowProps extends Intent {
	icon: Leading;
	title: string;
	/** A `Tag` after the title, which says where the thing belongs. */
	tag?: ReactNode;
	/** One or two lines under the title. */
	line?: string;
	/** What the person searches for. It is marked in the title and the line. A search with rules of its own gives the places it found in a text instead of the words. */
	find?: string | Places;
	/** One fact at the end. A time says what it refers to. */
	fact?: ReactNode;
	weight?: Weight;
	/** What the fact means. */
	tell?: Tell;
	/** The row goes to another page, and shows an arrow at its end. */
	next?: boolean;
	/** What the row opens is on screen. */
	current?: boolean;
	chosen?: boolean;
	/** Whether what a press opens in the place of the row is open. */
	expanded?: boolean;
	/** The page that a press opens. */
	href?: string;
	/** What a press does. A row with neither `href` nor `onOpen` only informs. */
	onOpen?: () => void;
}

/** One thing in a list: an icon, a title and one fact. */
export function Row({
	onFollow,
	href,
	onOpen,
	current,
	chosen,
	expanded,
	next,
	...row
}: RowProps) {
	const body = (
		<Body
			{...row}
			end={
				next && (
					<span className="-mr-1.5">
						<Icon name="ChevronRight" line="strong" />
					</span>
				)
			}
		/>
	);
	if (href === undefined && onOpen === undefined)
		return (
			<div
				aria-current={current ? "true" : undefined}
				className={`${ROW} ${current ? "bg-surface" : ""}`}
			>
				{body}
			</div>
		);
	const look = `${ROW} ${current || chosen ? "bg-surface" : "hover:bg-surface"}`;
	if (href !== undefined)
		return (
			<Follow onFollow={onFollow}>
				<a
					href={href}
					onClick={onOpen}
					aria-current={current ? "true" : undefined}
					className={look}
				>
					{body}
				</a>
			</Follow>
		);
	return (
		<button
			type="button"
			onClick={onOpen}
			aria-current={current ? true : undefined}
			aria-pressed={chosen}
			aria-expanded={expanded}
			className={look}
		>
			{body}
		</button>
	);
}

/** A row whose controls stand at its end, such as a text button or a switch. */
export function ControlRow({
	icon,
	title,
	tag,
	line,
	fact,
	mono,
	weight = "plain",
	tell,
	chosen,
	onOpen,
	children,
}: Pick<
	RowProps,
	"title" | "tag" | "line" | "fact" | "weight" | "tell" | "chosen" | "onOpen"
> & {
	icon?: Leading;
	/** The title is a command or a path. */
	mono?: boolean;
	children?: ReactNode;
}) {
	const inside =
		"flex min-w-0 flex-1 items-center gap-3 self-stretch py-1.5 pl-(--row-inset) text-left text-body";
	const content = (
		<>
			{icon && <Slot>{leadingOf(icon)}</Slot>}
			<span className="min-w-0 flex-1">
				<span className="flex items-center gap-2">
					<span
						className={`block truncate ${WEIGHTS[weight]} ${mono ? "font-mono text-small [word-spacing:0]" : ""}`}
					>
						{title}
					</span>
					{tag}
				</span>
				{line && (
					<span className="wrap-anywhere line-clamp-2 text-pretty text-ink-2 text-small">
						{line}
					</span>
				)}
			</span>
			{fact && (
				<span
					className={`max-w-1/2 shrink-0 truncate text-small tabular-nums ${tell ? TELLS[tell] : "text-ink-2"}`}
				>
					{fact}
				</span>
			)}
		</>
	);
	return (
		<div
			className={`row-reach flex items-center gap-3 rounded-xl pr-(--row-inset) transition-colors has-[>[title]:last-child]:gap-1 has-[>[title]:last-child]:pr-0.5 has-[fieldset]:pr-1 ${onOpen ? "hover:bg-surface" : ""}`}
		>
			{onOpen ? (
				<button
					type="button"
					aria-pressed={chosen}
					onClick={onOpen}
					className={inside}
				>
					{content}
				</button>
			) : (
				<div className={inside}>{content}</div>
			)}
			{children}
		</div>
	);
}

function revealFold(inside: HTMLDivElement | null) {
	inside?.scrollIntoView({ block: "nearest" });
}

/** A row that opens in its place and shows more. */
export function Fold({
	opened = false,
	acts,
	children,
	...row
}: Pick<RowProps, "icon" | "title" | "line" | "fact" | "weight" | "tell"> & {
	/** Whether it starts open. */
	opened?: boolean;
	/** Its buttons, under what it shows. */
	acts?: ReactNode;
	children: ReactNode | ((close: () => void) => ReactNode);
}) {
	const [controller] = useState(createCollapsibleController);
	return (
		<Collapsible data-row-host defaultOpen={opened} controller={controller}>
			{({ open }) => (
				<>
					<CollapsibleTrigger className={`${ROW} hover:bg-surface`}>
						<Body
							{...row}
							end={
								<span
									className={`-mr-1 transition-transform ${open ? "rotate-180" : ""}`}
								>
									<Icon name="ChevronDown" size="small" line="strong" />
								</span>
							}
						/>
					</CollapsibleTrigger>
					{open && (
						<CollapsiblePanel>
							<div
								ref={revealFold}
								className="enter scroll-my-8 pt-1 pb-3 pl-7.5 text-ink-2 text-small"
							>
								{typeof children === "function"
									? children(() => controller.close())
									: children}
								{acts && (
									<div className="mt-3">
										<ActionsInline>{acts}</ActionsInline>
									</div>
								)}
							</div>
						</CollapsiblePanel>
					)}
				</>
			)}
		</Collapsible>
	);
}

/** Short lines, one under the other, such as what was read. */
export function Lines({ lines }: { lines: readonly string[] }) {
	return (
		<ul className="grid gap-1">
			{lines.map((line, index) => (
				<li key={`${index}-${line}`}>{line}</li>
			))}
		</ul>
	);
}

type RadioProps = {
	type: "radio";
	value: string;
	/** A `ButtonIcon` at the end of the row, which does not choose, such as one that plays a sample. */
	beside?: ReactNode;
};

/** One selection across all its Choice rows, even in different sections. */
export function RadioGroup<Value extends string>({
	label,
	value,
	onChange,
	children,
}: {
	/** The accessible name of the set. */
	label: string;
	/** The selected value, or undefined when nothing is selected. */
	value: Value | undefined;
	/** The new selection shows until its save settles. Pass undefined for read-only review. */
	onChange: ((value: Value) => unknown) | undefined;
	/** Spread getRadioProps(value) onto each Choice. */
	children: (getRadioProps: (value: Value) => RadioProps) => ReactNode;
}) {
	const name = useId();
	const [now, hold] = useHeld(value);
	const getRadioProps = (value: Value): RadioProps => ({
		type: "radio",
		value,
	});
	return (
		<Radios<Value>
			aria-label={label}
			name={name}
			value={now ?? null}
			readOnly={!onChange}
			onValueChange={(next, { reason }) => {
				if (reason !== "item-press" && reason !== "list-navigation") return;
				if (onChange && next !== null) hold(next, () => onChange(next));
			}}
			className="grid grid-cols-1 has-[>section]:gap-[inherit]"
		>
			{children(getRadioProps)}
		</Radios>
	);
}

type CheckboxProps = {
	/** A checkbox is independent of every other row. */
	type: "checkbox";
	/** Whether the box is checked. */
	checked: boolean;
	/** The new state shows until its save settles. Pass undefined for read-only review. */
	onChange: ((checked: boolean) => unknown) | undefined;
};

const CHOICE = `${LINE} group/choice py-(--row-padding) hover:bg-surface aria-checked:bg-surface`;

function CheckboxChoice({
	checked,
	onChange,
	children,
}: CheckboxProps & { children: ReactNode }) {
	const [now, hold] = useHeld(checked);
	return (
		<Checkbox
			checked={now}
			readOnly={!onChange}
			onCheckedChange={(next, { reason }) => {
				if (reason === "press" && onChange && typeof next === "boolean")
					hold(next, () => onChange(next));
			}}
			className={CHOICE}
		>
			<Slot>
				<Tick on={now} />
			</Slot>
			{children}
		</Checkbox>
	);
}

/** A radio bound by RadioGroup, or an independent checkbox. */
export function Choice({
	title,
	detail,
	fact,
	weight = "strong",
	...control
}: (RadioProps | CheckboxProps) & {
	/** The visible name of the option. */
	title: string;
	/** A line below the name. */
	detail?: string;
	/** A fact at the end of the name's line. */
	fact?: ReactNode;
	/** The emphasis of the name. */
	weight?: Weight;
}) {
	const words = (
		<span className="min-w-0 flex-1">
			<span className="flex items-baseline gap-3">
				<span className={`min-w-0 flex-1 truncate ${WEIGHTS[weight]}`}>
					{title}
				</span>
				<span className="shrink-0 text-ink tabular-nums">{fact}</span>
			</span>
			{detail && <span className="block text-ink-2 text-small">{detail}</span>}
		</span>
	);
	if (control.type === "checkbox")
		return <CheckboxChoice {...control}>{words}</CheckboxChoice>;
	return (
		<div data-row-host className="relative grid grid-cols-1">
			<Radio
				value={control.value}
				className={`${CHOICE} ${control.beside ? "pr-14" : ""}`}
			>
				<Slot>
					<span className="size-4.5 rounded-full border-[1.5px] border-ink-3 group-aria-checked/choice:border-[5.5px] group-aria-checked/choice:border-act" />
				</Slot>
				{words}
			</Radio>
			{control.beside && (
				<span className="absolute inset-y-0 -right-2.5 flex items-center">
					{control.beside}
				</span>
			)}
		</div>
	);
}

/** The box of a check, without a control around it. */
export function Tick({ on, some }: { on: boolean; some?: boolean }) {
	const { labels } = use(UiLocale);
	return (
		<span
			aria-hidden
			className={`flex size-4.5 shrink-0 items-center justify-center rounded-md transition-colors forced-colors:outline ${on || some ? "bg-act text-on-act" : "bg-page shadow-[inset_0_0_0_1.5px_var(--ink-3)]"}`}
		>
			{(on || some) && (
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="3"
					strokeLinecap="round"
					strokeLinejoin="round"
					className="size-3.5"
				>
					<title>{some ? labels.some : labels.chosen}</title>
					<path d={some ? "M5 12h14" : "M20 6 9 17l-5-5"} />
				</svg>
			)}
		</span>
	);
}

/** An icon with a few words beside it, for what a page has to say. */
export function Note({
	icon,
	title,
	acts,
	ref,
	children,
}: {
	icon: Leading;
	title?: string;
	/** Its buttons, under the words. */
	acts?: ReactNode;
	ref?: Ref<HTMLDivElement>;
	children?: ReactNode;
}) {
	return (
		<div ref={ref} className="flex gap-3 text-body text-ink-2">
			<Slot>{leadingOf(icon)}</Slot>
			<div className="wrap-anywhere min-w-0 flex-1 text-pretty">
				{title && <p className="font-semibold text-ink">{title}</p>}
				{children}
				{acts && (
					<div className="mt-3">
						<ActionsInline>{acts}</ActionsInline>
					</div>
				)}
			</div>
		</div>
	);
}

/** What a list says in place of its rows. */
export function Empty({ children }: { children: ReactNode }) {
	return (
		<p role="status" className="py-2 text-pretty text-body text-ink-2">
			{children}
		</p>
	);
}
