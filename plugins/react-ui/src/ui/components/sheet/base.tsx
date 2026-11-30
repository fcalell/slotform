import type { Dialog } from "@base-ui/react/dialog";
import { cn } from "@slotform/ui-core/cn";
import type { Acting } from "@slotform/ui-core/react/acts";
import { askDiscard } from "@slotform/ui-core/react/confirm";
import { hasBody, submitOf, useFrame } from "@slotform/ui-core/react/read";
import {
	TouchedContext,
	usePageTurn,
	useTouchState,
} from "@slotform/ui-core/react/touched";
import { useWords } from "@slotform/ui-core/react/words";
import type { Selection } from "@slotform/ui-core/read";
import { SCROLL_Y } from "@slotform/ui-core/roster/shared";
import {
	SHEET_FOOT,
	SHEET_PARTS,
	SHEET_PARTS_END,
} from "@slotform/ui-core/roster/sheet";
import type { ReactNode } from "react";
import { DIVIDER } from "../../atoms/section/card.tsx";
import type { Act } from "../../lib/act.ts";
import { useAct } from "../../lib/act.ts";
import type { Empty } from "../../lib/empty.tsx";
import { FIELDS, firstTabbable } from "../../lib/focus.ts";
import { useTouch } from "../../lib/media.ts";
import { FrameBody, stillOf } from "../../lib/read.tsx";
import { useScrolls } from "../../lib/scrolls.ts";
import { Scroller, useScroller } from "../../lib/window.tsx";
import { ActionBarBase } from "../action-bar/base.tsx";
import { SheetHead } from "./head.tsx";
import { SheetLayer } from "./layer.tsx";

const BODY = `flex flex-col grow min-h-0 overscroll-contain ${SCROLL_Y}`;
const PARTS = "flex flex-col";
const FOOT =
	"flex items-center rounded-b-sheet touch:flex-col touch:items-stretch touch:rounded-b-none";
const END_ONLY = "justify-end";

/** A submit that runs nothing: the viewer says they have taken in what the sheet shows ("I saved them"), and the press closes the sheet. */
export interface Acknowledge {
	/** The acknowledgement's words (a short phrase; truncates). */
	label: string;
	onAct?: never;
	sheet?: never;
}

/** What completes a sheet: an act, or an acknowledgement that closes it. */
export type SheetSubmit = Act | Acknowledge;

function acknowledges(submit: SheetSubmit): submit is Acknowledge {
	return submit.onAct === undefined && submit.sheet === undefined;
}

/** The act a sheet's submit runs: its own, or the sheet's close where it acknowledges. Outside the package's exports. */
export function submitAct(submit: SheetSubmit, close: () => void): Act {
	return acknowledges(submit) ? { label: submit.label, onAct: close } : submit;
}

interface SheetBaseProps {
	open: boolean;
	onClose: () => void;
	onOpen?: () => void;
	title: string;
	description?: string;
	back?: () => void;
	submit?: SheetSubmit;
	acts?: Act[];
	centred?: boolean;
	read?: Selection<unknown>;
	empty?: Empty;
	acting?: Acting<number>;
	focus?: "field";
	handle?: Dialog.Handle<unknown>;
	children?: ReactNode;
	fields?: ReactNode;
	nested?: ReactNode;
}

/** A sheet over the scrim: on touch raised from the bottom edge, its submit alone in the foot after the body, a blocked submit's reason under it; on the desktop a card centred across the page, its top a static inset under the viewport's top, capped at the viewport less the page inset, its body scrolling, with the submit after Cancel in the foot (alone where it acknowledges), or a decision centred. */
export function SheetBase({
	open,
	onClose,
	onOpen,
	title,
	description,
	back,
	submit: given,
	acts,
	centred: decision,
	handle,
	acting: holder,
	focus,
	read,
	empty,
	children,
	fields,
	nested,
}: SheetBaseProps) {
	const touch = useTouch();
	const frame = useFrame(read);
	const words = useWords();
	const own = useAct<number>("line");
	const { waiting, ended } = submitOf(words, frame.shape);
	const acknowledging = given !== undefined && acknowledges(given);
	const offered = given && submitAct(given, onClose);
	const acting = holder ?? own;
	const footless = acts === undefined && offered === undefined;
	const body =
		hasBody(frame, children) || fields ? (
			<FrameBody frame={frame} fit="part" empty={empty}>
				{children ? (
					<div
						className={cn(
							SHEET_PARTS,
							PARTS,
							footless && !fields && SHEET_PARTS_END,
						)}
					>
						{children}
					</div>
				) : null}
				{fields}
			</FrameBody>
		) : null;
	const [touchedValue, setTouched] = useTouchState();
	const { leave } = touchedValue;
	const scroll = useScroller();
	useScrolls(scroll.node);
	const asks = !decision && leave.asks();
	const dismiss = () => {
		if (!asks) return onClose();
		void leave
			.attempt(() => askDiscard(words))
			.then((discard) => {
				if (discard) onClose();
			});
	};
	const centred = decision === true && !touch;
	usePageTurn(open, title, description, () => setTouched(false));
	const head = (
		<SheetHead
			title={title}
			description={description}
			back={back}
			frame={frame}
			centred={centred}
			close={!acts}
			holds={acting.holds}
			asks={asks}
			onClose={onClose}
		/>
	);
	const bar =
		acts ??
		(offered
			? touch || acknowledging
				? [offered]
				: [{ label: words.cancel, onAct: dismiss }, offered]
			: undefined);
	const actionBar = bar ? (
		<ActionBarBase
			acts={bar}
			acting={acting}
			painted={waiting}
			ended={acts ? undefined : ended}
		/>
	) : null;
	const footer = actionBar ? (
		<div className={cn(SHEET_FOOT, FOOT, END_ONLY)}>{actionBar}</div>
	) : null;
	const content = centred ? (
		<>
			{head}
			{body}
			{actionBar}
		</>
	) : (
		<>
			{head}
			{body ? (
				<div
					ref={scroll.ref}
					aria-busy={(frame.holds && frame.shape === "waiting") || undefined}
					data-still={stillOf(frame)}
					className={cn(BODY, DIVIDER)}
				>
					<Scroller value={scroll}>{body}</Scroller>
				</div>
			) : null}
			{footer}
		</>
	);
	return (
		<SheetLayer
			handle={handle}
			open={open}
			onOpen={onOpen}
			onClose={() => {
				if (!acting.holds) dismiss();
			}}
			place={decision ? "centred" : undefined}
			focus={
				focus === "field"
					? (popup) => popup?.querySelector("input") ?? true
					: acts
						? (popup) =>
								[...(popup?.querySelectorAll("button") ?? [])].find(
									(act) => act.textContent === acts[0]?.label,
								) ?? true
						: () =>
								firstTabbable(scroll.holder.current, FIELDS) ??
								firstTabbable(scroll.holder.current) ??
								true
			}
			onChange={() => setTouched(true)}
			nested={nested}
		>
			<TouchedContext value={touchedValue}>{content}</TouchedContext>
		</SheetLayer>
	);
}
