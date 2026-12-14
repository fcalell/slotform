import { Collapsible } from "@base-ui/react/collapsible";
import type { Offered } from "@slotform/ui-core/acts";
import { cn } from "@slotform/ui-core/cn";
import type {
	Band as BandData,
	IconLinkAct,
	Reorder,
	Row as RowData,
	RowItem as RowItemData,
	Run,
} from "@slotform/ui-core/descriptors";
import {
	factsOnly,
	listedRows,
	optionReads,
	ownCount,
} from "@slotform/ui-core/list-state";
import {
	type Frame,
	useCollection,
	useFrame,
	useOptions,
	useSelections,
} from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import {
	combine,
	type Datum,
	isEnded,
	isSelection,
	pagesOf,
	type Selection,
	sampleOf,
} from "@slotform/ui-core/read";
import { SECTION, SECTION_BODY } from "@slotform/ui-core/roster/section";
import { ROWS } from "@slotform/ui-core/roster/shared";
import { type ReactNode, use, useId, useMemo, useRef, useState } from "react";
import { SheetCard } from "../../atoms/section/card.tsx";
import type { IconAct, MenuEntry, Sheeted } from "../../lib/act.ts";
import type { Closed } from "../../lib/closed.ts";
import type { Empty } from "../../lib/empty.tsx";
import { DEEPER, HeadingContext } from "../../lib/heading.ts";
import {
	busyOf,
	FrameBody,
	FrameLine,
	StateLine,
	stillOf,
} from "../../lib/read.tsx";
import { useMovable } from "../../lib/reorder.ts";
import { SectionHead } from "./head.tsx";
import { isList, keyOf, Rows } from "./rows.tsx";

const BOX = "min-w-0";
const BODY = ROWS;

/** A band as the platform draws it: its act may open a sheet. */
export type Band = Omit<BandData, "act"> & {
	act?: Offered<IconAct | IconLinkAct>;
};

type WithReads<T> = T extends unknown
	? {
			[K in keyof T]: K extends "act" | "more"
				? Offered<Sheeted<T[K]>>
				: K extends "facts"
					? T[K] extends readonly (infer F)[] | undefined
						? Datum<readonly Datum<F>[]>
						: never
					: K extends "title" | "line" | "value" | "options" | "checked"
						? Datum<Exclude<T[K], undefined>>
						: K extends "switch" | "pick"
							? WithReads<T[K]>
							: K extends "children"
								? T[K] extends readonly (infer C)[] | undefined
									? readonly WithReads<C>[] | undefined
									: never
								: T[K];
		}
	: never;

/** A row of a Section's sheet: a row item or a file, its reads widened to a `Datum`. */
export type Row<V extends string | null = string, Q = unknown> = WithReads<
	RowData<V, Q>
>;
/** A row item as the platform draws it. */
export type RowItem<V extends string | null = string, Q = unknown> = WithReads<
	RowItemData<V, Q>
>;

interface SectionHeadProps extends Closed {
	/** Under the title (a sentence; wraps); `""` and an undefined one draw no line. */
	description?: Datum<string>;
	/** Set, the title folds the body, and this is its initial fold: `true` starts folded, `false` open. */
	folded?: boolean;
	/** Called as a foldable section opens or closes, with whether it is now open. */
	onToggle?: (open: boolean) => void;
	/** The section's one act, at the head's end: an icon act, or an icon link to a route. */
	act?: Offered<IconAct | IconLinkAct>;
	/** The section's other acts, in a menu under the more act after its act. */
	more?: Offered<readonly MenuEntry[]>;
}

type Parts = SectionHeadProps & {
	/** The heading (a short phrase; truncates on the desktop and wraps on touch); a title whose read ended draws no head. */
	title: Datum<Run>;
	/** The body's parts, each a card of its own: a Form, a Table, a Stats, a BarChart, or a `Card` around anything else. */
	children?: ReactNode;
	/** Not given on a parts Section. */
	items?: never;
	/** Not given on a parts Section. */
	groups?: never;
} & (
		| {
				/** Not given with `empty`. */
				read?: undefined;
				/** Not given without a `read`. */
				empty?: never;
		  }
		| {
				/** What the section's body holds, read once for the frame: its failure and a missing record stand in the body's place. */
				read: Selection<unknown>;
				/** Left out when `empty` says its own sentence. */
				description?: undefined;
				/** What the body says when the `read` is empty: the sentence and the act after it, standing in the body's place. */
				empty?: Empty;
		  }
		| {
				/** What the section's body holds, read once for the frame: its failure and a missing record stand in the body's place. */
				read: Selection<unknown>;
				/** What the section holds, under its title (a sentence; wraps). */
				description: Datum<string>;
				/** The act the body offers when the `read` is empty, alone in a hairline frame, the description saying what the section holds. */
				empty?: Required<Pick<Empty, "act">>;
		  }
	);

type Sheet<V extends string | null, Q> = SectionHeadProps & {
	/** The heading (a short phrase; truncates); a Section with no title is the sheet alone. */
	title?: Datum<Run>;
	/** The sheet's rows: constants, or a selection that paints as many rows as it last loaded until its read lands; one row given alone is a value, no list. */
	items: Datum<readonly Row<V, Q>[]> | Row<V, Q>;
	/** The sheet's bands, in order, each over the rows whose `group` is its `key`; a selection is the section's own read as `items` is. */
	groups?: Datum<readonly Band[]>;
	/** The sheet's rows can be moved by a drag, by Alt with the arrow keys and from each row's more menu; a flat sheet only. */
	reorder?: Reorder;
	/** Not given on a sheet: its rows are the body. */
	children?: never;
	/** What the sheet says when its `items` are empty: the sentence and the act that makes the first one, in place of the generic sentence. */
	empty?: Empty;
};

/** A titled stretch of a page over its rows, or its parts. */
export type SectionProps<V extends string | null = string, Q = unknown> =
	| Parts
	| Sheet<V, Q>;

/** A heading (the heading size at 500) with its count in the meta ink, description, act and more act over its body; the title folds the body when `folded` is set, at the heading size folded or not. */
export function Section<V extends string | null = string, Q = unknown>(
	props: SectionProps<V, Q>,
) {
	return props.items === undefined ? (
		<PartsSection {...props} />
	) : (
		<SheetSection {...props} />
	);
}

function paintOf<V extends string | null, Q>(
	items: Datum<readonly Row<V, Q>[]>,
): Row | undefined {
	if (!isSelection(items)) return undefined;
	const one = sampleOf(items);
	if (one === undefined || !isList(one)) return one;
	const row = one as RowItem;
	return typeof row.facts === "string" ? { ...row, facts: [""] } : row;
}

function emptyOf(
	description: Datum<string> | undefined,
	empty: Empty | Required<Pick<Empty, "act">> | undefined,
	none: string,
): { sentence?: Datum<string>; act?: Empty["act"] } | undefined {
	if (
		description === undefined ||
		(empty && "sentence" in empty && empty.sentence)
	)
		return empty;
	return empty?.act ? { act: empty.act } : { sentence: none };
}

function PartsSection(props: Parts) {
	const { read, empty, description, children } = props;
	const words = useWords();
	const frame = useFrame(read);
	const body =
		read === undefined ? (
			children
		) : (
			<FrameBody frame={frame} empty={emptyOf(description, empty, words.none)}>
				{children}
			</FrameBody>
		);
	return <Titled {...props} list={false} frame={frame} body={body} />;
}

const NO_ROWS: readonly Row[] = [];

function SheetSection<V extends string | null, Q>(props: Sheet<V, Q>) {
	const { title, groups, description, empty } = props;
	const one = !Array.isArray(props.items) && !isSelection(props.items);
	const items = (one ? [props.items] : props.items) as Datum<
		readonly Row<V, Q>[]
	>;
	const words = useWords();
	const together = [items, groups].filter(isSelection);
	const lone = isSelection(items) && together.length === 1;
	const whole =
		lone || together.length === 0
			? items
			: combine(together as [Selection<unknown>], (...values) =>
					isSelection(items) ? values[0] : items,
				);
	const collection = useCollection(whole as Datum<readonly Row<V, Q>[]>);
	const { drawn } = collection;
	const [bands] = useSelections([groups] as const);
	const frame: Frame =
		!isSelection(items) && !isSelection(groups) && items.length === 0
			? { ...collection.frame, shape: "empty" }
			: collection.frame;
	const box = useRef<HTMLDivElement>(null);
	const loaded = drawn.painted ? NO_ROWS : (drawn.value as readonly Row[]);
	const { rows: ordered, movable } = useMovable({
		reorder: props.reorder,
		on:
			props.reorder !== undefined &&
			!drawn.painted &&
			groups === undefined &&
			!loaded.some((row) => "children" in row && row.children !== undefined),
		source: drawn.painted ? undefined : drawn.value,
		rows: loaded,
		idOf: keyOf,
		box,
	});
	const paint = useMemo(() => paintOf(items), [items]);
	const forms = (
		<FrameBody
			frame={frame}
			fit="part"
			empty={emptyOf(description, empty, words.none)}
		>
			{title === undefined ? <FrameLine frame={frame} /> : null}
			<PicksLine rows={loaded} />
			<SheetCard box={box}>
				<Rows
					drawn={drawn.painted ? drawn : { ...drawn, value: ordered }}
					more={pagesOf(items)}
					box={box}
					paint={paint}
					groups={bands.painted ? undefined : bands.value}
					movable={movable}
					counted={
						!one &&
						title !== undefined &&
						!factsOnly(drawn.value as readonly Row[])
					}
				/>
			</SheetCard>
		</FrameBody>
	);
	const body =
		isEnded(frame.shape) || frame.shape === "empty" ? (
			<SheetCard>{forms}</SheetCard>
		) : (
			forms
		);
	if (title === undefined) return body;
	return (
		<Titled
			{...props}
			title={title}
			list={!one && (drawn.painted || !factsOnly(drawn.value))}
			frame={frame}
			count={
				drawn.painted || (isSelection(items) && ownCount(drawn.value))
					? undefined
					: listedRows(drawn.value).length
			}
			body={body}
		/>
	);
}

function PicksLine({ rows }: { rows: readonly Row[] }) {
	const words = useWords();
	const options = optionReads(rows);
	const picks =
		options.length === 0
			? undefined
			: combine(options as [Selection<unknown>], () => null);
	const { drawn, retry } = useOptions(picks);
	if (!drawn.painted) return null;
	if (drawn.phase === "failed")
		return (
			<StateLine
				sentence={words.readFailed}
				act={{ label: words.retry, onAct: retry }}
			/>
		);
	return drawn.phase === "missing" ? (
		<StateLine sentence={words.missing} />
	) : null;
}

function Titled(
	props: SectionHeadProps & {
		title: Datum<Run>;
		frame: Frame;
		list: boolean;
		count?: number;
		body: ReactNode;
	},
) {
	const {
		title,
		list,
		count,
		description,
		folded,
		onToggle,
		act,
		more,
		frame,
		body,
	} = props;
	const level = use(HeadingContext);
	const bodyId = useId();
	const [open, setOpen] = useState(folded !== true);
	return (
		<Collapsible.Root
			render={<section />}
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				onToggle?.(next);
			}}
			aria-busy={busyOf(frame)}
			data-still={stillOf(frame)}
			className={cn(SECTION, ROWS, BOX)}
		>
			<SectionHead
				title={title}
				list={list}
				count={count}
				description={description}
				act={act}
				more={more}
				foldable={folded !== undefined}
				open={open}
				bodyId={bodyId}
				frame={frame}
			/>
			{body == null || body === false ? null : (
				<Collapsible.Panel
					id={bodyId}
					keepMounted
					className={cn(SECTION_BODY, BODY)}
				>
					<HeadingContext value={DEEPER[level]}>{body}</HeadingContext>
				</Collapsible.Panel>
			)}
		</Collapsible.Root>
	);
}
