import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@slotform/ui-core/cn";
import type { RowTitle, RowTrailing, Run } from "@slotform/ui-core/descriptors";
import { stepOf } from "@slotform/ui-core/drag";
import {
	isAbsent,
	isCopy,
	isStatusFact,
	splitFacts,
	titleWords,
	valueCut,
} from "@slotform/ui-core/list-state";
import { useClock } from "@slotform/ui-core/react/clock";
import { useRow, useSelections } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import { endedSentence, paints } from "@slotform/ui-core/read";
import { CODE_NAME } from "@slotform/ui-core/roster/code";
import {
	DEFINITION_ASIDE,
	DEFINITION_ASIDE_LABEL,
	DEFINITION_ASIDE_LINE,
	DEFINITION_BOX,
	DEFINITION_LABEL,
	DEFINITION_LINE,
	DEFINITION_NAME,
	DEFINITION_STACKED,
} from "@slotform/ui-core/roster/form-field";
import {
	DEFINITION_ABSENT,
	ROW_ACTS,
	ROW_BOX,
	ROW_CURRENT_BAR,
	ROW_END,
	ROW_INLINE,
	ROW_LEADING,
	ROW_LEADING_STATUS,
	ROW_TEXT_FLOOR,
	ROW_TITLE_LINE,
	ROW_TRAILING,
	row,
	rowTitle,
	rowTitleLines,
} from "@slotform/ui-core/roster/row";
import {
	BLOCK_IN,
	CENTRED,
	CHOSEN_PRESS_WASH,
	COVER_HIT,
	DROP_ON,
	FIGURES,
	PRESS_WASH,
	text,
	YIELDS_FIRST,
} from "@slotform/ui-core/roster/shared";
import { isCurrent } from "@slotform/ui-core/route";
import { filled, isCode, META_TAIL, runsOf } from "@slotform/ui-core/runs";
import { sameBy } from "@slotform/ui-core/same-by";
import {
	type KeyboardEvent,
	memo,
	type PointerEvent,
	type ReactNode,
	useState,
} from "react";
import { IconButtonBase } from "../../atoms/button/glyph.tsx";
import {
	Badge,
	BadgesLine,
	ChipBadge,
	LockBadge,
	MarkBadge,
	StatusBadge,
	WarningBadge,
	WordsBadge,
} from "../../atoms/row/badges.tsx";
import {
	First,
	Leading,
	type RowTree,
	TreeLead,
	treeFold,
} from "../../atoms/row/leading.tsx";
import { EndMark } from "../../atoms/row/marks.tsx";
import { StatusBase } from "../../atoms/status/base.tsx";
import { ChangeMark } from "../../atoms/status/change.tsx";
import { ageShort } from "../../lib/age.ts";
import { CodeCut, CodeWhole, RunText, Soft } from "../../lib/code.tsx";
import { press, useDrop, useOffers, useTouchHold } from "../../lib/drag.ts";
import { useTouch } from "../../lib/media.ts";
import { follow, navigate, useRoute } from "../../lib/navigate.ts";
import { Painted } from "../../lib/paint.tsx";
import { FailedMark, RetryButton, RetryMark } from "../../lib/read.tsx";
import {
	type Edge,
	type Movable,
	movesOf,
	stepKey,
} from "../../lib/reorder.ts";
import type { VarStyle } from "../../lib/style.ts";
import { HeldPick } from "../picker/body.tsx";
import { RowTrigger } from "../picker/row.tsx";
import type { RowItem as RowItemData } from "../section/index.tsx";
import { HeldSwitch } from "../switch/base.tsx";
import {
	ActLine,
	hasMore,
	PaintedAct,
	PaintedMore,
	RowAct,
	RowMore,
} from "./acts.tsx";
import { CopyAct, IdValue, WHOLE } from "./fact.tsx";
import { RowProgress } from "./progress.tsx";
import { StatusValue } from "./status.tsx";
import { TITLE_ADAPTS, TITLE_COMPACT } from "./title.ts";

const ROW_WHOLE = "relative flex items-start min-h-row";
const ROW_LABELLED = "relative";
const LINE_WRAPS = "flex-wrap gap-y-gap";
const TEXT_READS = "basis-[min(100%,var(--container-measure-short))]";
const LINE_FIRST = "items-start self-stretch";
const TEXT_FIRST = "min-h-line-body justify-center";
const LABEL = "wrap-normal text-start";
const TREE_ITEM = "focus-visible:-outline-offset-2";
const TREE_WASH =
	"isolate before:absolute before:inset-y-0 before:end-0 before:start-[calc(var(--spacing-pad)+var(--tree-depth)*var(--spacing-stack))] before:-z-1 before:rounded-[inherit] before:[transition:inherit]";
const TREE_CURRENT =
	"before:bg-wash-selected before:shadow-[inset_calc(3*var(--spacing-hairline))_0_0_var(--color-accent)] before:rounded-s-none";
const TREE_PRESS = "hover:before:bg-wash-hover active:before:bg-wash-press";
const TREE_CHOSEN_PRESS =
	"hover:before:bg-wash-selected-hover active:before:bg-wash-press";
const LEADING = "flex shrink-0 items-center justify-center";
const TICK = "relative size-target";
const CONTAINED = "@container/row";
const TEXT_WORDS = "basis-auto w-min max-w-full shrink-0";
const TEXT_ADAPTS =
	"row-two-line:basis-auto row-two-line:w-min row-two-line:max-w-full row-two-line:shrink-0";
const BADGES_APART = "[contain:inline-size]";
const BADGES_APART_ADAPTS = "row-two-line:[contain:inline-size]";
const TEXT_LINES = "flex flex-col grow min-w-0 gap-badge";
const TEXT_LISTS = {
	plain: `${TEXT_LINES} ${ROW_TEXT_FLOOR}`,
	reads: `${TEXT_LINES} ${TEXT_READS} ${YIELDS_FIRST}`,
	controlled: `${TEXT_LINES} ${YIELDS_FIRST}`,
	whole: `${TEXT_LINES} ${TEXT_WORDS}`,
};
function textGroup(form: keyof typeof TEXT_LISTS, adapts: boolean): string {
	return adapts ? `${TEXT_LISTS[form]} ${TEXT_ADAPTS}` : TEXT_LISTS[form];
}
const TITLE = "truncate";
const TITLE_WHOLE = "min-w-0";
const TITLE_CODE_BOX = "flex items-center min-w-0 overflow-hidden";
const CODE_WHOLE = "wrap-anywhere";
const END = "relative flex items-center min-w-0 ms-auto pointer-events-none";
const POINTED = "pointer-events-auto";
const END_SELF = "self-center";
const END_LINE = "h-line-body";
const END_WHOLE = "shrink-0";
const HEAD = "flex flex-wrap items-start min-w-0";
const HEAD_END = "self-start";
const HEAD_TEXT = "flex flex-col grow max-w-full";
const HEAD_WORDS = "min-w-min";
const TRAILING = "min-w-0 max-w-measure-short truncate";
const TRAILING_WHOLE = "shrink-0";
const CONTROL = "flex shrink-0";
const PICK = "flex min-w-0";
const META_CODE = "flex min-w-0";
const META_FREE = "break-words";
const BADGES_INLINE = "min-w-0 shrink";
const INLINE_ADAPTS =
	"row-two-line:flex-col row-two-line:items-stretch row-two-line:gap-badge";
const INLINE_TITLE = "shrink-0 max-w-full";
const LINE_TEXT = WHOLE;
const LINE_BELOW = "mt-badge";
const ACTS = "flex shrink-0 items-center pointer-events-auto";
const VALUE_STATUS = "flex items-center h-line-body pointer-events-none";

const NO_FACTS: readonly unknown[] = [];

const noDrag = (event: { preventDefault: () => void }) =>
	event.preventDefault();

interface RowInternal {
	tree?: RowTree;
	painted?: boolean;
	at?: number;
	arrived?: boolean;
	id?: string;
	movable?: Movable;
	edge?: Edge;
}

type RowProps<V extends string | null = string> = Omit<
	RowItemData<V>,
	"key" | "children" | "group"
> &
	RowInternal;

function Age(props: { moment: string }) {
	return useClock((now) => ageShort(props.moment, now));
}

function trailingWord(trailing: RowTrailing): ReactNode {
	if ("age" in trailing)
		return (
			<>
				<Age moment={trailing.age} />
				{trailing.beside === undefined
					? null
					: `${META_TAIL}${trailing.beside}`}
			</>
		);
	if ("count" in trailing) return String(trailing.count);
	return trailing.value;
}

/** The one row of a Section's sheet, whatever it holds. */
export function RowBase<V extends string | null = string>(props: RowProps<V>) {
	const {
		change: kind,
		label,
		leading,
		title,
		facts: offered,
		line,
		trailing,
		lock: lockGiven,
		progress,
		dim = false,
		wrap: wraps = false,
		switch: toggle,
		pick,
		act,
		more,
		href,
		selected,
		onOpen,
		tree,
		painted = false,
		at = 0,
		arrived = false,
		drag,
		drop,
		id,
		movable,
		edge,
	} = props;
	const labelled = label !== undefined;
	const labelText = typeof label === "object" ? label.code : label;
	const words = useWords();
	const route = useRoute();
	const { mark: dropMark, over } = useDrop(painted ? undefined : drop, href);
	const dragged = painted ? undefined : drag;
	const offers = useOffers(
		dragged?.kind,
		() => dragged as NonNullable<typeof dragged>,
	);
	const moves =
		movable && id !== undefined && !painted
			? movesOf(words, movable, id, edge)
			: [];
	const extra = [...offers, ...moves];
	const draggable =
		!painted && (dragged !== undefined || movable !== undefined);
	useTouchHold(draggable);
	const [fades] = useState(arrived);
	const [read, said, lineRead] = useSelections([title, offered, line]);
	const given: readonly unknown[] =
		!said.painted && Array.isArray(said.value) ? said.value : NO_FACTS;
	const each = useSelections(given);
	const { ended, busy, retry } = useRow([title, offered, line, ...given]);
	const failed = ended === "failed";
	const waitsTitle = !ended && (painted || paints(read));
	const waitsFacts =
		!ended && (painted || paints(said) || each.some((fact) => paints(fact)));
	const waitsLine =
		!ended && line !== undefined && (painted || paints(lineRead));
	const inert = waitsTitle || waitsFacts || waitsLine;
	const toldLine =
		ended || painted || lineRead.painted ? undefined : lineRead.value;
	const hasLine =
		waitsLine || (toldLine !== undefined && runsOf(toldLine).some(filled));
	const plain = painted || read.painted ? undefined : read.value;
	const named = painted
		? ""
		: (labelText ?? (plain === undefined ? "" : titleWords(plain)));
	const current =
		!inert && (selected ?? (href !== undefined && isCurrent(href, route)));
	const opens =
		!inert && !ended && (href !== undefined || onOpen !== undefined);
	const live = failed || opens;
	const child = tree !== undefined && tree.depth > 0;
	const moreActs = hasMore(more);
	const ticks = leading !== undefined && "check" in leading;
	const blocked = ticks && !painted ? leading.check.blocked : undefined;
	const change = painted ? undefined : kind;
	const lockReason =
		typeof lockGiven === "object" ? lockGiven.reason : lockGiven;
	const lock = ended ? undefined : lockReason;
	const lockHref =
		ended || typeof lockGiven !== "object" ? undefined : lockGiven.href;
	const copied = isCopy(plain) ? plain.code : undefined;
	const shape = (waitsTitle && title !== undefined ? read.value : plain) as
		| RowTitle
		| undefined;
	const wrap = wraps || (label !== undefined && isCopy(shape));
	const sketched = paints(said) ? [""] : [];
	const drawn = said.painted
		? sketched
		: each
				.filter((fact) => !fact.painted || paints(fact))
				.map((fact) => fact.value);
	const split = splitFacts(drawn);
	const status = split.facts.flatMap((part) =>
		part.kind === "status" ? [part.fact] : [],
	)[0];
	const warnings = split.facts.filter((part) => part.kind === "warning");
	const factWords = split.facts.flatMap((part) =>
		part.kind === "words" ? [part.fact] : [],
	);
	const chips = painted
		? []
		: split.facts.filter((part) => part.kind === "chip");
	let told: Run[];
	if (ended) told = [endedSentence(words, ended)];
	else if (waitsFacts) told = factWords;
	else told = factWords.filter(filled);
	const hasTitle = title !== undefined && !ended;
	const hasMeta = told.length > 0;
	const endFacts = painted ? [] : split.quiet;
	const metaFacts = painted
		? []
		: split.facts.filter((part) => part.kind === "mark");
	const marked =
		status !== undefined ||
		warnings.length > 0 ||
		lock !== undefined ||
		chips.length > 0 ||
		metaFacts.length > 0;
	const touch = useTouch();
	const twoLined = marked || (touch && (hasMeta || hasLine));
	const adapts = !twoLined && !wrap && hasMeta;
	const oneLine = !wrap && !twoLined;
	const contained = !touch && (adapts || marked);
	const onFirst =
		wrap || (labelled && !touch && (hasMeta || hasLine || twoLined));
	const dotFirst =
		(!oneLine || hasLine) &&
		!onFirst &&
		leading !== undefined &&
		"tone" in leading;
	const quotedWraps =
		!painted &&
		twoLined &&
		typeof plain === "object" &&
		!Array.isArray(plain) &&
		"quoted" in plain;
	const reads =
		labelled && hasMeta && (pick !== undefined || toggle !== undefined);
	const controlled = !labelled && (pick !== undefined || toggle !== undefined);
	const wordsWhole = !wrap && !quotedWraps;
	let form: keyof typeof TEXT_LISTS = "plain";
	if (wordsWhole && touch) form = "whole";
	else if (reads) form = "reads";
	else if (controlled) form = "controlled";
	const bar =
		progress && !painted ? <RowProgress {...progress} name={named} /> : null;
	const column = cn(
		textGroup(form, wordsWhole && contained),
		onFirst && !wrap && TEXT_FIRST,
	);
	const [stood, stand] = useState<string>();
	const actLine =
		act === undefined || painted ? null : <ActLine act={act} stood={stood} />;
	const parts: Run[] = blocked !== undefined ? [blocked, ...told] : told;
	const [only] = parts;
	const coded =
		!painted && parts.length === 1 && only && isCode(only) ? only : undefined;
	const trailed = trailing ? (
		<span
			className={cn(
				ROW_TRAILING,
				TRAILING,
				!("value" in trailing) && TRAILING_WHOLE,
			)}
		>
			{painted ? <Painted role="figure" at={at} /> : trailingWord(trailing)}
		</span>
	) : null;
	const lockBadge =
		lock === undefined ? null : (
			<LockBadge key="lock" reason={lock} href={lockHref} painted={painted} />
		);
	const badges: ReactNode[] = [];
	if (!ended) {
		if (blocked !== undefined)
			badges.push(<WordsBadge key="blocked" fact={blocked} />);
		let locked = lockBadge === null;
		if (!locked && status === undefined) {
			badges.push(lockBadge);
			locked = true;
		}
		let led = false;
		split.facts.forEach((part, index) => {
			if (painted && (part.kind === "chip" || part.kind === "mark")) return;
			const key = `fact-${index}`;
			if (part.kind === "status") {
				const badge = (
					<StatusBadge key={key} status={part.fact} painted={painted} />
				);
				if (led) {
					badges.push(badge);
					return;
				}
				led = true;
				badges.push(badge);
				if (!locked) badges.push(lockBadge);
				locked = true;
			} else if (part.kind === "warning")
				badges.push(
					<WarningBadge key={key} warning={part.fact} painted={painted} />,
				);
			else if (part.kind === "chip")
				badges.push(<ChipBadge key={key} chip={part.fact} />);
			else if (part.kind === "mark")
				badges.push(<MarkBadge key={key} mark={part.fact} />);
			else if (waitsFacts) badges.push(<Badge key={key} painted />);
			else if (filled(part.fact))
				badges.push(<WordsBadge key={key} fact={part.fact} />);
		});
	}
	let titleLine: ReactNode = null;
	if (hasTitle) {
		const whole = wrap || quotedWraps;
		const box = cn(
			rowTitle({ lines: rowTitleLines(dim) }),
			whole
				? TITLE_WHOLE
				: cn(TITLE, touch && TITLE_COMPACT, contained && TITLE_ADAPTS),
			FIGURES,
			oneLine && hasMeta && INLINE_TITLE,
		);
		if (waitsTitle) {
			if (isStatusFact(shape))
				titleLine = (
					<span className={VALUE_STATUS}>
						<StatusBase painted />
					</span>
				);
			else if (isCopy(shape)) titleLine = <IdValue painted at={at} />;
			else
				titleLine = (
					<span className={box}>
						<Painted role="title" at={at} />
					</span>
				);
		} else if (isCopy(plain)) {
			if (whole) titleLine = <IdValue stem={plain.code} whole />;
			else {
				const { stem, tail } = valueCut(plain.code);
				titleLine = <IdValue stem={stem} tail={tail} />;
			}
		} else if (isAbsent(plain)) {
			titleLine = (
				<span className={cn(box, DEFINITION_ABSENT)}>{plain.absent}</span>
			);
		} else if (isStatusFact(plain)) {
			titleLine = (
				<span className={VALUE_STATUS}>
					<StatusValue status={plain} />
				</span>
			);
		} else if (plain !== undefined && isCode(plain)) {
			titleLine = whole ? (
				<span
					className={cn(rowTitle({ lines: rowTitleLines(dim) }), TITLE_WHOLE)}
				>
					<code className={cn(CODE_NAME, CODE_WHOLE)}>
						<CodeWhole code={plain.code} />
					</code>
				</span>
			) : (
				<span
					className={cn(
						rowTitle({ lines: rowTitleLines(dim) }),
						TITLE_CODE_BOX,
						oneLine && hasMeta && INLINE_TITLE,
					)}
				>
					<CodeCut code={plain.code} />
				</span>
			);
		} else if (plain !== undefined) {
			titleLine = (
				<span className={box}>
					{typeof plain === "string" ? (
						<Soft text={plain} />
					) : (
						<RunText
							runs={runsOf(plain)}
							whole={whole}
							wraps={whole}
							fit="name"
						/>
					)}
				</span>
			);
		}
	}
	const partRole = cn(text({ role: "meta" }), FIGURES);
	let metaNode: ReactNode = null;
	if (ended && told[0] !== undefined)
		metaNode = (
			<span
				className={cn(
					partRole,
					oneLine ? "min-w-0 shrink truncate" : META_FREE,
				)}
			>
				<RunText runs={runsOf(told[0])} whole wraps={!oneLine} fit="name" />
			</span>
		);
	else if (coded && !marked)
		metaNode = (
			<span className={cn(partRole, oneLine ? META_CODE : META_FREE)}>
				{oneLine ? (
					<CodeCut code={coded.code} />
				) : (
					<code className={cn(CODE_NAME, CODE_WHOLE)}>
						<CodeWhole code={coded.code} />
					</code>
				)}
			</span>
		);
	else if (badges.length > 0)
		metaNode = (
			<BadgesLine
				wrap={!oneLine}
				adapts={adapts}
				className={cn(
					oneLine && BADGES_INLINE,
					wordsWhole && touch && BADGES_APART,
					wordsWhole && contained && BADGES_APART_ADAPTS,
				)}
			>
				{badges}
			</BadgesLine>
		);
	const lineNode: ReactNode = hasLine ? (
		<span className={cn(partRole, LINE_TEXT, metaNode !== null && LINE_BELOW)}>
			{waitsLine || toldLine === undefined ? (
				<Painted role="sentence" at={at} />
			) : (
				<RunText runs={runsOf(toldLine)} whole wraps fit="name" />
			)}
		</span>
	) : null;
	let control: ReactNode = null;
	if (ended)
		control = (
			<span className={cn("flex items-center", ROW_END, POINTED)}>
				<FailedMark />
				{failed ? <RetryMark busy={busy} /> : null}
			</span>
		);
	else if (toggle)
		control = (
			<span className={cn(CONTROL, POINTED)}>
				<HeldSwitch
					{...toggle}
					label={painted ? "" : named}
					painted={inert}
					disabled={lock !== undefined}
				/>
			</span>
		);
	let copyAct: ReactNode = null;
	if (!ended && waitsTitle && isCopy(shape))
		copyAct = <IconButtonBase icon="Copy" label="" painted />;
	else if (!ended && copied !== undefined)
		copyAct = <CopyAct label={labelText ?? copied} value={copied} />;
	const acted = act !== undefined || moreActs || extra.length > 0;
	const acting = acted || copyAct !== null;
	const folding = tree ? treeFold(tree, named, words) : null;
	const hasEnd =
		folding !== null ||
		endFacts.length > 0 ||
		trailed !== null ||
		control !== null ||
		pick !== undefined ||
		acting;
	const headed = touch && twoLined && !labelled && hasEnd && titleLine !== null;
	const pointed = tree ? -1 : undefined;
	const rove = tree && !tree.tabbable ? (-1 as const) : undefined;
	let hit = null;
	if (failed)
		hit = (
			<RetryButton
				data-hit=""
				busy={busy}
				retry={retry}
				aria-label={`${words.retry} ${named}`}
				className={COVER_HIT}
			/>
		);
	else if (opens && href !== undefined)
		hit = (
			// biome-ignore lint/a11y/useAnchorContent: the hit covers the row, named by its title
			<a
				data-hit=""
				href={href}
				onClick={follow}
				aria-label={named}
				aria-current={!tree && current ? "page" : undefined}
				tabIndex={pointed}
				className={COVER_HIT}
			/>
		);
	else if (opens && onOpen)
		hit = (
			<BaseButton
				data-hit=""
				aria-label={named}
				onClick={onOpen}
				aria-current={!tree && current ? "true" : undefined}
				tabIndex={pointed}
				className={COVER_HIT}
			/>
		);
	const openOnEnter = (event: KeyboardEvent<HTMLElement>) => {
		if (event.key !== "Enter" || event.target !== event.currentTarget) return;
		if (href !== undefined) navigate(href);
		else onOpen?.();
	};
	const onPress = draggable
		? (event: PointerEvent<HTMLElement>) =>
				press(event, () => ({
					drag: dragged,
					label: named,
					reorder: movable && id !== undefined ? { id, ...movable } : undefined,
				}))
		: undefined;
	const onMoveKey = (event: KeyboardEvent<HTMLElement>) => {
		const step = stepKey(event);
		if (!step || !movable || id === undefined) return;
		const { target } = event;
		if (!(target instanceof HTMLElement)) return;
		if (target.closest("input, textarea, select, [contenteditable]")) return;
		event.preventDefault();
		const to = stepOf(movable.ids(), id, step);
		if (!to) return;
		movable.move(id, to);
		queueMicrotask(() => target.focus());
	};
	const treeItem = tree
		? {
				role: "treeitem",
				tabIndex: tree.tabbable ? 0 : -1,
				"aria-level": tree.depth + 1,
				"aria-setsize": tree.size,
				"aria-posinset": tree.place,
				"aria-expanded": tree.fold?.open,
				"data-key": tree.key,
				"aria-current": current ? ("page" as const) : undefined,
				onKeyDown: opens ? openOnEnter : undefined,
			}
		: {};
	let actNode: ReactNode = null;
	if (act) {
		if (painted) actNode = <PaintedAct at={at} icon />;
		else actNode = <RowAct act={act} stand={stand} at={at} />;
	}
	let moreNode: ReactNode = null;
	if ((more !== undefined && hasMore(more)) || extra.length > 0) {
		if (painted) moreNode = <PaintedMore named={named} />;
		else
			moreNode = (
				<RowMore more={more} extra={extra} named={named} tabIndex={rove} />
			);
	}
	const endGroup = hasEnd ? (
		<span
			className={cn(
				ROW_END,
				END,
				headed ? HEAD_END : END_SELF,
				END_LINE,
				pick === undefined && END_WHOLE,
			)}
		>
			{endFacts.map((mark) => (
				<EndMark key={mark.label} mark={mark} />
			))}
			{trailed}
			{control}
			{pick ? (
				<span className={cn(PICK, POINTED)}>
					<HeldPick
						{...pick}
						trigger={(face) => (
							<RowTrigger
								face={{
									...face,
									painted: face.painted || inert,
									handed: {
										...face.handed,
										tabIndex: rove ?? face.handed.tabIndex,
									},
								}}
								label={pick.label}
								placeholder={pick.placeholder}
							/>
						)}
					/>
				</span>
			) : null}
			{acting ? (
				<span className={cn(ROW_ACTS, ACTS)}>
					{actNode}
					{copyAct}
					{moreNode}
				</span>
			) : null}
			{folding ? <span className={cn("flex", POINTED)}>{folding}</span> : null}
		</span>
	) : null;
	const blank = titleLine === null && metaNode === null && lineNode === null;
	let textNode: ReactNode = null;
	if (!blank && headed)
		textNode = (
			<span className={column}>
				<span className={cn(ROW_TITLE_LINE, HEAD)}>
					<span className={cn(HEAD_TEXT, TEXT_READS, HEAD_WORDS)}>
						{titleLine}
					</span>
					{endGroup}
				</span>
				{metaNode}
				{lineNode}
				{actLine}
				{bar}
			</span>
		);
	else if (!blank)
		textNode = (
			<span className={column}>
				{oneLine && titleLine !== null && metaNode !== null ? (
					<span className={cn(ROW_INLINE, CENTRED, adapts && INLINE_ADAPTS)}>
						{titleLine}
						{metaNode}
					</span>
				) : (
					<>
						{titleLine}
						{metaNode}
					</>
				)}
				{lineNode}
				{actLine}
				{bar}
			</span>
		);
	const aside = labelled && textNode === null;
	const body = (
		<>
			{tree ? <TreeLead tree={tree} /> : null}
			{change ? (
				<First on={onFirst || headed} top={headed && !wrap}>
					<ChangeMark kind={change} />
				</First>
			) : null}
			{leading ? (
				<First
					on={onFirst || dotFirst || headed}
					top={(dotFirst || headed) && !wrap}
				>
					<span
						className={cn(
							"tone" in leading ? ROW_LEADING_STATUS : ROW_LEADING,
							LEADING,
							ticks && TICK,
						)}
					>
						<Leading
							leading={leading}
							named={named}
							painted={painted}
							tabIndex={rove}
						/>
					</span>
				</First>
			) : null}
			{textNode}
			{headed ? null : endGroup}
		</>
	);
	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: a pointer's move; the keyboard moves from the hit and the menu
		<div
			{...treeItem}
			{...dropMark}
			{...(movable && id !== undefined ? { "data-row": id } : {})}
			onPointerDown={onPress}
			onDragStart={draggable ? noDrag : undefined}
			{...(movable ? { onKeyDown: onMoveKey } : {})}
			style={rails(tree)}
			inert={inert || undefined}
			className={cn(
				row({ state: current && !child ? "selected" : "rest" }),
				labelled
					? cn(
							DEFINITION_BOX,
							DEFINITION_STACKED,
							ROW_LABELLED,
							(twoLined || onFirst) && "items-start",
							aside && DEFINITION_ASIDE,
						)
					: cn(wrap ? ROW_WHOLE : ROW_BOX, contained && CONTAINED),
				fades && BLOCK_IN,
				child
					? cn(
							TREE_WASH,
							current && TREE_CURRENT,
							live && (current ? TREE_CHOSEN_PRESS : TREE_PRESS),
						)
					: cn(
							current && ROW_CURRENT_BAR,
							live && (current ? CHOSEN_PRESS_WASH : PRESS_WASH),
						),
				tree && TREE_ITEM,
				draggable && "touch:select-none",
				over && DROP_ON,
			)}
		>
			{hit}
			{labelled ? (
				<>
					<span
						className={cn(DEFINITION_LABEL, aside && DEFINITION_ASIDE_LABEL)}
					>
						<span
							className={cn(
								text({ role: typeof label === "object" ? "code" : "body" }),
								DEFINITION_NAME,
								LABEL,
							)}
						>
							{painted ? <Painted role="name" at={at} /> : labelText}
						</span>
					</span>
					<div
						className={cn(
							DEFINITION_LINE,
							CENTRED,
							reads && LINE_WRAPS,
							onFirst ? LINE_FIRST : "items-center",
							contained && CONTAINED,
							aside && DEFINITION_ASIDE_LINE,
						)}
					>
						{body}
					</div>
				</>
			) : (
				body
			)}
		</div>
	);
}

function rails(tree: RowTree | undefined): VarStyle | undefined {
	if (!tree) return undefined;
	return {
		...(tree.under > 0 && { "--rule-depth": tree.under }),
		...(tree.depth > 0 && { "--tree-depth": tree.depth }),
	};
}

interface RowItemProps {
	item: RowItemData;
	id: string;
	index?: number;
	painted: boolean;
	depth?: number;
	under?: number;
	size?: number;
	place?: number;
	open?: boolean;
	tabbable?: boolean;
	fold?: (key: string) => void;
	arrived?: boolean;
	movable?: Movable;
	edge?: Edge;
}

function RowItemBase({
	item,
	id,
	index,
	painted,
	depth,
	under = 0,
	size = 1,
	place = 1,
	open,
	tabbable = false,
	fold,
	arrived,
	movable,
	edge,
}: RowItemProps) {
	const tree: RowTree | undefined =
		depth === undefined
			? undefined
			: {
					depth,
					under,
					size,
					place,
					key: id,
					fold:
						open === undefined
							? undefined
							: { open, onToggle: () => fold?.(id) },
					tabbable,
				};
	const { key: _key, ...rest } = item;
	return (
		<RowBase
			{...rest}
			tree={tree}
			painted={painted}
			arrived={arrived}
			at={index}
			id={id}
			movable={movable}
			edge={edge}
		/>
	);
}

/** One row of a Section from its item: a refetch that changes one item renders that row alone. */
export const RowItem = memo(RowItemBase, sameBy("item", "arrived"));
