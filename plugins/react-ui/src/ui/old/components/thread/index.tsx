import { stampsTime } from "@slotform/ui-core/clock";
import { cn } from "@slotform/ui-core/cn";
import type {
	Attachment,
	MessageDetail,
	Runs,
} from "@slotform/ui-core/descriptors";
import type { Mutation } from "@slotform/ui-core/form";
import { PAINT_TURNS } from "@slotform/ui-core/paint";
import { useArrivals } from "@slotform/ui-core/react/arrive";
import {
	type Frame,
	FrameHolds,
	useCollection,
	useFrameRead,
} from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import {
	type Datum,
	type Drawn,
	isEnded,
	NO_HOLDS,
	type Selection,
	turnOf,
} from "@slotform/ui-core/read";
import { THREAD, THREAD_COLUMN } from "@slotform/ui-core/roster/thread";
import { sameBy } from "@slotform/ui-core/same-by";
import {
	memo,
	type ReactElement,
	type ReactNode,
	type RefObject,
	use,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import type { Closed } from "../../../lib/closed.ts";
import { PageTitle, useFootRegion } from "../../../lib/container.ts";
import type { Empty } from "../../../lib/empty.tsx";
import {
	FrameBody,
	FrameLine,
	StateLine,
	stillOf,
} from "../../../lib/read.tsx";
import { useScrolls } from "../../../lib/scrolls.ts";
import { Scroller, useScroller, Window } from "../../../lib/window.tsx";
import { WaitingReply } from "../../atoms/message/waiting.tsx";
import { MessageBase } from "../message/base.tsx";
import {
	MessageInput,
	type MessageInputProps,
	type TextPlace,
} from "../message-input/index.tsx";
import { SheetDocked } from "../sheet/docked.tsx";
import type { SheetProps } from "../sheet/index.tsx";
import { Latest } from "./latest.tsx";

/** The input under the messages. */
export type ComposerProps = MessageInputProps;

/** Where a log is read: at its latest, or with the message of this `key` first in view, its top `offset` pixels above the view's. */
export type ThreadReading = "latest" | { key: string; offset: number };

export type { TextPlace };

/** The input of a `Thread` drawn on its own, to give a `Pane`'s `foot` (a short run of text in a field, its attachments, the notice under it, Send and Stop; the props are the Thread's `composer`). */
export function Composer(props: ComposerProps) {
	return <MessageInput {...props} />;
}

const STACK = "flex flex-col";
const FILL = "flex flex-col grow min-h-0";
const REGION = "relative flex flex-col grow min-h-0 overflow-y-clip";
const SCROLLS = "flex flex-col grow min-h-0 overflow-y-auto focus-ring-inside";
const FOOT = "flex flex-col shrink-0 min-h-0";
const AT_END = 1;
const EMPTY = "grow justify-center";

/** One function per `Message` region, each called with a loaded item and reading only it: a message draws again only when its item changes. */
export interface MessageRegions<T> {
	/** The item's React key, unique in the thread. */
	key: (item: T) => string;
	/** Who said it: `you`, `other` or `system`. */
	author: (item: T) => "you" | "other" | "system";
	/** Who said it, by name: drawn over `other`'s reply, yours draws none; a system line takes none (a short phrase; wraps). */
	name?: (item: T) => string | undefined;
	/** What was said (text; wraps): plain text for `you` and `system`, markdown for `other`. */
	body: (item: T) => string;
	/** When it was said, an ISO moment: stamped on a turn whose turn before is another author's or in another minute, so a run of one author's turns in one minute reads its time once, on its first. */
	at?: (item: T) => string | undefined;
	/** What came with a turn: its attachments, one row over its bubble or reply; a system line takes none. */
	attachments?: (item: T) => readonly Attachment[] | undefined;
	/** Where a turn came from ("via email", "Front desk"), before its time; a system line takes none (each a short phrase; the line breaks between a part's words). */
	from?: (item: T) => Runs | undefined;
	/** The reply is still arriving: an `other` turn whose open Markdown marker at its end draws in its own form (see `Message`); a turn of yours or a system line takes none. */
	streaming?: (item: T) => boolean | undefined;
	/** What a system line opens: the line becomes the act; a turn takes none. */
	onOpen?: (item: T) => (() => void) | undefined;
	/** What stands under a system line (a row, a free act's code, a fold); a turn takes none. */
	detail?: (item: T) => MessageDetail | undefined;
}

/** A conversation: its messages from items, over the input that adds to it. */
export type ThreadProps<T = unknown, P extends Mutation = Mutation> = Closed & {
	/** The items the messages draw, oldest first: constants, or a selection, which paints two turns until its read lands, an ask of yours over the other author's reply (`PAINT_TURNS`). */
	items: Datum<readonly T[]>;
	/** The `Message` regions. */
	message: MessageRegions<T>;
	/** The input under the messages, where a message is written and sent: what is written, its attachments, the notice under it, and the sending and stopping of an answer. */
	composer?: ComposerProps;
	/** A task over the input: while it is `open` it docks in the foot in the input's place, the log keeping two rows above it. Where the input is the Pane's foot, the sheet is the Pane's too. */
	sheet?: SheetProps<P>;
	/** A reply from the other author is on its way: the loaded log ends on one waiting message of theirs, until it is cleared. */
	replying?: boolean;
	/** The turn being written, a read the app declares (a stream: `streamRead` or `read(options, { kind: "stream" })`, whose `stop()` ends it and resolves with the partial value, or a slice of a channel read): it draws after the items from its own subscription, so a chunk renders only it. */
	reply?: Selection<T | null | undefined>;
	/** What the log says when the `items` read is empty: the sentence and the act that makes the first message, centred where the messages would stand with the composer kept. Without one the log says the generic sentence. */
	empty?: Empty;
	/** Where the log was being read when it last unmounted, given back as `onReading` heard it: the log mounts again with that message at the same height in its view, or at the latest when it was there or that message is gone. */
	reading?: ThreadReading;
	/** Hears where the log is read as it scrolls: the latest, or the first message in view by its `key` and how far its top stands above the view's. */
	onReading?: (reading: ThreadReading) => void;
};

function ThreadItemBase<T>({
	item,
	regions,
	streaming,
	arrives,
	unstamped,
}: {
	item: T;
	regions: RefObject<MessageRegions<T>>;
	streaming?: boolean;
	arrives?: boolean;
	unstamped?: boolean;
}) {
	const [rises] = useState(arrives);
	const read = regions.current;
	const author = read.author(item);
	const body = read.body(item);
	const at = unstamped ? undefined : read.at?.(item);
	if (author !== "system")
		return (
			<MessageBase
				author={author}
				arrives={rises}
				name={read.name?.(item)}
				body={body}
				at={at}
				attachments={read.attachments?.(item)}
				from={read.from?.(item)}
				streaming={
					author === "other" ? (streaming ?? read.streaming?.(item)) : undefined
				}
			/>
		);
	const opens = read.onOpen?.(item) !== undefined;
	let detail = read.detail?.(item);
	const row = detail?.row;
	if (row?.onOpen)
		detail = {
			row: {
				...row,
				onOpen: () => regions.current.detail?.(item)?.row?.onOpen?.(),
			},
		};
	return (
		<MessageBase
			author="system"
			arrives={rises}
			body={body}
			at={at}
			onOpen={opens ? () => regions.current.onOpen?.(item)?.() : undefined}
			detail={detail}
		/>
	);
}

const ThreadItem = memo(
	ThreadItemBase,
	sameBy("item"),
) as typeof ThreadItemBase;

const WAITING = "replying";

function ReplyTurn<T>(props: {
	reply: Selection<T | null | undefined>;
	regions: RefObject<MessageRegions<T>>;
	after: string | undefined;
	painted: boolean;
}) {
	const { reply, regions, after, painted } = props;
	const words = useWords();
	const {
		state: { form, value },
		retry,
	} = useFrameRead(reply, turnOf);
	const begun = useArrivals(form === "waiting" ? [WAITING] : [], !painted);
	if (painted || form === "none") return null;
	if (form === "waiting") return <WaitingReply arrives={begun.has(WAITING)} />;
	const item = value as T | null | undefined;
	if (item != null && regions.current.key(item) === after) return null;
	return (
		<>
			{item == null ? null : (
				<ThreadItem
					item={item}
					regions={regions}
					streaming={form === "writing"}
				/>
			)}
			{form === "stopped" || form === "failed" ? (
				<StateLine
					sentence={form === "failed" ? words.readFailed : words.replyStopped}
					act={{ label: words.retry, onAct: retry }}
				/>
			) : null}
		</>
	);
}

function messageAt<T>(
	props: Omit<ThreadProps<T>, "sheet">,
	drawn: Drawn<readonly T[]>,
	regions: RefObject<MessageRegions<T>>,
	arrived: ReadonlySet<string>,
	awaits: boolean,
	index: number,
): ReactElement {
	if (drawn.painted)
		return (
			<MessageBase
				key={index}
				painted
				author={PAINT_TURNS[index] ?? "other"}
				name={props.message.name !== undefined}
				at={index}
			/>
		);
	const item = drawn.value[index] as T;
	const key = props.message.key(item);
	const reply = awaits && props.message.author(item) === "other";
	const before = index > 0 ? (drawn.value[index - 1] as T) : undefined;
	const turn = (of: T) => ({
		author: props.message.author(of),
		at: props.message.at?.(of),
	});
	return (
		<ThreadItem
			key={key}
			item={item}
			regions={regions}
			arrives={arrived.has(key) && !reply}
			unstamped={!stampsTime(turn(item), before && turn(before))}
		/>
	);
}

function tailOf<T>(
	props: Omit<ThreadProps<T>, "sheet">,
	drawn: Drawn<readonly T[]>,
	regions: RefObject<MessageRegions<T>>,
	ended: boolean,
	arrived: ReadonlySet<string>,
): ReactNode {
	const painted = drawn.painted && !ended;
	const last = drawn.painted ? undefined : drawn.value.at(-1);
	return (
		<>
			{props.replying && !painted ? (
				<WaitingReply arrives={arrived.has(WAITING)} />
			) : null}
			{props.reply ? (
				<ReplyTurn
					reply={props.reply}
					regions={regions}
					painted={painted}
					after={last === undefined ? undefined : props.message.key(last)}
				/>
			) : null}
		</>
	);
}

/** The messages, a log region so an arriving one is announced, a sections gap apart, one rung above a reply's block gap, and the input a sections gap under them. */
export function Thread<T, P extends Mutation = Mutation>(
	props: ThreadProps<T, P>,
) {
	const { sheet } = props;
	const { drawn, frame } = useCollection(props.items);
	const regions = useRef(props.message);
	regions.current = props.message;
	const dock = useRef<HTMLDivElement>(null);
	const region = useFootRegion(sheet?.open === true, dock);
	const foot = sheet?.open ? (
		<SheetDocked {...sheet} region={region.value} />
	) : props.composer ? (
		<MessageInput {...props.composer} />
	) : undefined;
	return (
		<div
			ref={foot ? region.ref : undefined}
			data-still={stillOf(frame)}
			data-thread=""
			className={cn(FILL, THREAD)}
		>
			<div className={REGION}>
				<FrameHolds holds={frame.held}>
					<FrameLine frame={frame} />
					<Log thread={props} drawn={drawn} frame={frame} regions={regions} />
				</FrameHolds>
			</div>
			{foot ? (
				<div ref={dock} className={FOOT}>
					<FrameHolds holds={NO_HOLDS}>{foot}</FrameHolds>
				</div>
			) : null}
		</div>
	);
}

function Log<T>(props: {
	thread: Omit<ThreadProps<T>, "sheet">;
	drawn: Drawn<readonly T[]>;
	frame: Frame;
	regions: RefObject<MessageRegions<T>>;
}) {
	const { thread, drawn, frame, regions } = props;
	const ended = isEnded(frame.shape);
	const empty = frame.shape === "empty";
	const column = THREAD_COLUMN;
	const count = ended
		? 0
		: drawn.painted
			? PAINT_TURNS.length
			: drawn.value.length;
	const awaiting = useRef(false);
	const awaits =
		thread.replying === true || thread.reply !== undefined || awaiting.current;
	useEffect(() => {
		awaiting.current = thread.replying === true;
	});
	const arrived = useArrivals(
		drawn.painted || ended
			? []
			: [
					...drawn.value.map(thread.message.key),
					...(thread.replying ? [WAITING] : []),
				],
		!drawn.painted && !ended,
	);
	const tail = tailOf(thread, drawn, regions, ended, arrived);
	const title = use(PageTitle);
	const log = useRef<HTMLDivElement>(null);
	const scroll = useScroller(log);
	useScrolls(scroll.node);
	const content = useRef<HTMLDivElement>(null);
	const resumes = useRef(
		thread.reading === "latest" ? undefined : thread.reading,
	);
	const atEnd = useRef(resumes.current === undefined);
	const range = useRef<readonly number[]>([]);
	const loaded = !drawn.painted && !ended && !empty;
	const resumed = resumes.current;
	const at =
		loaded && resumed
			? drawn.value.findIndex(
					(item) => thread.message.key(item) === resumed.key,
				)
			: -1;
	const opening =
		resumed && at !== -1 ? { index: at, offset: resumed.offset } : undefined;
	const laid = useRef<[number, number]>([0, 0]);
	const [away, setAway] = useState(false);
	useLayoutEffect(() => {
		const scroller = log.current;
		const inner = content.current;
		if (!scroller || !inner) return;
		const follow = () => {
			if (atEnd.current) scroller.scrollTop = scroller.scrollHeight;
			laid.current = [scroller.clientHeight, scroller.scrollHeight];
		};
		follow();
		const observer = new ResizeObserver(follow);
		observer.observe(scroller);
		observer.observe(inner);
		return () => observer.disconnect();
	}, []);
	useLayoutEffect(() => {
		if (!resumes.current || drawn.painted) return;
		resumes.current = undefined;
		const scroller = log.current;
		if (opening) setAway(true);
		else if (scroller) {
			atEnd.current = true;
			scroller.scrollTop = scroller.scrollHeight;
		}
	});
	const hear = (scroller: HTMLElement) => {
		const onReading = thread.onReading;
		const inner = content.current;
		if (!onReading || !inner || !loaded) return;
		if (atEnd.current) {
			onReading("latest");
			return;
		}
		const top = scroller.getBoundingClientRect().top;
		const rows = [...inner.children]
			.filter((node) => !node.hasAttribute("data-spacer"))
			.slice(0, range.current.length);
		const first = rows.findIndex(
			(node) => node.getBoundingClientRect().bottom > top,
		);
		const item = drawn.value[range.current[first] ?? -1];
		const row = rows[first];
		if (item === undefined || !row) return;
		onReading({
			key: thread.message.key(item),
			offset: top - row.getBoundingClientRect().top,
		});
	};
	const toLatest = () => {
		const scroller = log.current;
		if (!scroller) return;
		atEnd.current = true;
		setAway(false);
		scroller.scrollTop = scroller.scrollHeight;
	};
	return (
		<>
			<div
				ref={scroll.ref}
				role="log"
				aria-labelledby={title}
				onScroll={(event) => {
					const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
					const [height, content] = laid.current;
					const shifted = clientHeight !== height || scrollHeight !== content;
					if (shifted && atEnd.current) return;
					const end = scrollHeight - scrollTop - clientHeight <= AT_END;
					atEnd.current = end;
					setAway(!end);
					hear(event.currentTarget);
				}}
				className={SCROLLS}
			>
				<Scroller value={scroll}>
					<div
						ref={content}
						className={cn(THREAD, STACK, column, empty && EMPTY)}
					>
						{ended || empty ? (
							<FrameBody
								frame={frame}
								fit={empty ? "part" : "frame"}
								empty={thread.empty}
							/>
						) : (
							<Window
								count={count}
								keyOf={(index) =>
									drawn.painted
										? index
										: thread.message.key(drawn.value[index] as T)
								}
								row={(index) =>
									messageAt(thread, drawn, regions, arrived, awaits, index)
								}
								box={content}
								end
								opening={opening}
								onRange={(indices) => {
									range.current = indices;
								}}
							/>
						)}
						{tail}
					</div>
				</Scroller>
			</div>
			<Latest shown={away} onBack={toLatest} />
		</>
	);
}
