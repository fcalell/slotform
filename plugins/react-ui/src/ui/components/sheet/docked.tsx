import { cn } from "@slotform/ui-core/cn";
import type { ProcedureCall } from "@slotform/ui-core/form";
import { BACK_GLYPH } from "@slotform/ui-core/list-state";
import {
	TouchedContext,
	usePageTurn,
	useTouchState,
} from "@slotform/ui-core/react/touched";
import { useWords } from "@slotform/ui-core/react/words";
import { BLOCK_IN, text } from "@slotform/ui-core/roster/shared";
import {
	DOCKED_FLOOR_ROWS,
	SHEET_DOCKED_BODY,
	SHEET_DOCKED_FLOOR,
	SHEET_DOCKED_FOOT,
	SHEET_DOCKED_HEAD,
	SHEET_HEAD_ROW,
} from "@slotform/ui-core/roster/sheet";
import { lineBox } from "@slotform/ui-core/roster/text";
import { dockedBodyMax } from "@slotform/ui-core/tokens";
import {
	type ReactNode,
	useEffect,
	useId,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { DIVIDER } from "../../atoms/section/card.tsx";
import type { FootRegionValue } from "../../lib/container.ts";
import { FIELDS, focusFirst } from "../../lib/focus.ts";
import { useScrolls } from "../../lib/scrolls.ts";
import { Scroller, useScroller } from "../../lib/window.tsx";
import { ActionBarBase } from "../action-bar/base.tsx";
import { Button } from "../button/index.tsx";
import type { FormProps } from "../form/index.tsx";
import { type SheetSubmit, submitAct } from "./base.tsx";
import { useSheetForm } from "./form.tsx";

const ROOT = "flex flex-col w-full min-h-0";
const HEAD = "flex items-start shrink-0";
const HEAD_MAIN = "flex flex-col grow min-w-0";
const FIRST_LINE = "flex shrink-0 items-center h-lh";
const TITLE = "min-w-0";
const BODY =
	"min-h-0 overflow-y-auto overscroll-contain focus-visible:-outline-offset-2";
const CONTENT = "flex flex-col";
const FOOT = "shrink-0";
const FOOT_ROW =
	"flex items-center justify-end touch:flex-col touch:items-stretch";
const COLUMN = "max-w-measure touch:max-w-none";

interface SheetDockedProps<P extends ProcedureCall = ProcedureCall> {
	open: boolean;
	onClose: () => void;
	title: string;
	description?: string;
	back?: () => void;
	submit?: SheetSubmit;
	form?: FormProps<P>;
	region: FootRegionValue;
	children?: ReactNode;
}

/** A `Sheet` a Thread or a Pane draws in its foot: no scrim, portal or dialog, the foot's raised cell its surface. */
export function SheetDocked<P extends ProcedureCall>({
	open,
	onClose,
	title,
	description,
	back,
	submit,
	form,
	region,
	children,
}: SheetDockedProps<P>) {
	const { acting, fields } = useSheetForm(form, open, []);
	const words = useWords();
	const titleId = useId();
	const root = useRef<HTMLElement>(null);
	const scroll = useScroller();
	const body = scroll.node;
	const [pinned, setPinned] = useState({ parts: 0, floor: 0 });
	useScrolls(body);
	const [touchedValue, setTouched] = useTouchState();
	const page = usePageTurn(open, title, description, () => setTouched(false));
	useLayoutEffect(() => {
		const sheet = root.current;
		if (!sheet || !body) return;
		const measure = () => {
			const parts = Math.round(
				sheet.getBoundingClientRect().height -
					body.getBoundingClientRect().height,
			);
			const floor =
				DOCKED_FLOOR_ROWS *
				Number.parseFloat(
					getComputedStyle(sheet).getPropertyValue("--spacing-row"),
				);
			setPinned((last) =>
				last.parts === parts && last.floor === floor ? last : { parts, floor },
			);
		};
		measure();
		const resize = new ResizeObserver(measure);
		resize.observe(sheet);
		resize.observe(body);
		return () => resize.disconnect();
	}, [body]);
	useEffect(() => {
		if (!open || !body) return;
		const frame = requestAnimationFrame(() => {
			if (!focusFirst(body, FIELDS)) focusFirst(body);
			if (document.activeElement === document.body) focusFirst(root.current);
		});
		return () => cancelAnimationFrame(frame);
	}, [open, page, body]);
	if (!open) return null;
	const maxHeight =
		region.height > 0
			? dockedBodyMax({
					region: region.height,
					pinned: region.chrome + pinned.parts,
					floor: pinned.floor,
					logFloor: region.logFloor,
				})
			: undefined;
	const bar = submit ? (
		<ActionBarBase acts={[submitAct(submit, onClose)]} acting={acting} kept />
	) : null;
	const close = () => {
		if (!acting.holds) onClose();
	};
	return (
		<TouchedContext value={touchedValue}>
			<section
				ref={root}
				aria-labelledby={titleId}
				onKeyDown={(event) => {
					if (event.key !== "Escape") return;
					event.stopPropagation();
					close();
				}}
				onChange={touchedValue.touch}
				className={cn(COLUMN, ROOT, BLOCK_IN)}
			>
				<div className={cn(SHEET_HEAD_ROW, HEAD)}>
					{back ? (
						<div className={cn(lineBox({ role: "heading" }), FIRST_LINE)}>
							<Button glyph icon={BACK_GLYPH} label={words.back} onAct={back} />
						</div>
					) : null}
					<div className={cn(SHEET_DOCKED_HEAD, HEAD_MAIN)}>
						<h2 id={titleId} className={cn(text({ role: "heading" }), TITLE)}>
							{title}
						</h2>
						{description ? (
							<p className={text({ role: "meta" })}>{description}</p>
						) : null}
					</div>
					<div className={cn(lineBox({ role: "heading" }), FIRST_LINE)}>
						<Button glyph icon="X" label={words.close} onAct={close} />
					</div>
				</div>
				<div
					key={page}
					ref={scroll.ref}
					style={maxHeight === undefined ? undefined : { maxHeight }}
					className={BODY}
				>
					<div
						className={cn(
							CONTENT,
							DIVIDER,
							region.height > 0 && SHEET_DOCKED_FLOOR,
						)}
					>
						<Scroller value={scroll}>
							{children ? (
								<div className={cn(SHEET_DOCKED_BODY, CONTENT)}>{children}</div>
							) : null}
							{fields}
						</Scroller>
					</div>
				</div>
				{bar ? (
					<div className={cn(SHEET_DOCKED_FOOT, FOOT, FOOT_ROW)}>{bar}</div>
				) : null}
			</section>
		</TouchedContext>
	);
}
