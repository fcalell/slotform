import { useId, useLayoutEffect, useRef, useState } from "react";
import { OptionList, useOptions } from "../../lib/options.tsx";
import { usePopover } from "../../lib/popover.ts";
import { Icon } from "../icon/index.tsx";
import type { PickGroup } from "../pick/index.tsx";
import { useSetting } from "../setting/index.tsx";

const BOX =
	"[grid-area:1/1] min-w-0 whitespace-pre-wrap break-words px-3 pt-2.5 text-body";
const LEAST = 300;

/** A run of the text: a plain one, a name that stands for something, or a name that no longer does. */
export interface Piece {
	/** Where it starts in the text. */
	at: number;
	text: string;
	/** What the name stands for. */
	to?: unknown;
	/** The name stands for nothing. */
	lost?: boolean;
}

/** The names that can stand in the text, after an @. */
export interface Naming {
	/** What the list of names is, for a screen reader. */
	label: string;
	/** What the button that opens the list says. */
	insert: string;
	/** What it says when there is no name. */
	none: string;
	groups: readonly PickGroup[];
	/** What is written for a name, without the @. */
	labelOf: (id: string) => string | undefined;
	/** The whole text in runs. */
	piecesOf: (text: string) => Piece[];
}

const WHOLE = (text: string): Piece[] => [{ at: 0, text }];

export interface WriterProps {
	/** What is written. Inside a `Setting` its label is taken. */
	label?: string;
	value: string;
	placeholder?: string;
	names?: Naming;
	/** The text is a command. */
	mono?: boolean;
	/** The field starts with a few lines, for a short text. */
	short?: boolean;
	/** The field takes the focus when it appears. */
	focus?: boolean;
	wrong?: boolean;
	onChange: (value: string) => void;
}

/** A field for a long text. It is as high as its text, and an @ opens the names that can stand in it. */
export function Writer({
	label,
	value,
	placeholder,
	names,
	mono,
	short,
	focus,
	wrong,
	onChange,
}: WriterProps) {
	const { open, setOpen, box } = usePopover();
	const [from, setFrom] = useState(0);
	const [spot, setSpot] = useState({ x: 0, y: 0 });
	const [caret, setCaret] = useState(0);
	const area = useRef<HTMLTextAreaElement>(null);
	const mark = useRef<HTMLSpanElement>(null);
	const wanted = useRef<number>(undefined);
	const own = useId();
	const setting = useSetting();
	useLayoutEffect(() => {
		if (focus) area.current?.focus({ preventScroll: true });
	}, [focus]);
	useLayoutEffect(() => {
		const at = wanted.current;
		if (at === undefined) return;
		wanted.current = undefined;
		area.current?.focus();
		area.current?.setSelectionRange(at, at);
	});
	const pieces = (names?.piecesOf ?? WHOLE)(value);
	const find = open ? value.slice(from + 1, caret) : "";
	const put = (text: string, at: number) => {
		wanted.current = at;
		setCaret(at);
		onChange(text);
	};
	const pick = (id: string) => {
		const name = names?.labelOf(id);
		if (name === undefined) return;
		const after = value.slice(caret);
		const said = `@${name}${/^[\s.,:;!?)]/.test(after) ? "" : " "}`;
		put(value.slice(0, from) + said + after, from + said.length);
		setOpen(false);
	};
	const list = useOptions({ groups: names?.groups ?? [], find, onPick: pick });
	const shows = open && (list.flat.length > 0 || find === "");
	const here = shows ? list.flat[list.now] : undefined;
	useLayoutEffect(() => {
		if (!open || !mark.current || !box.current) return;
		const { offsetLeft, offsetTop, offsetHeight } = mark.current;
		setSpot({
			x: Math.max(0, Math.min(offsetLeft, box.current.clientWidth - LEAST)),
			y: offsetTop + offsetHeight + 4,
		});
	}, [open, box]);
	const watch = (text: string, at: number) => {
		setCaret(at);
		const begun = text.slice(0, at).match(/(?:^|[\s(“"])@([^@\n]{0,30})$/);
		if (!begun || !names) {
			setOpen(false);
			return;
		}
		setFrom(at - (begun[1] ?? "").length - 1);
		list.setAt(0);
		setOpen(true);
	};
	const insert = () => {
		const at = area.current?.selectionStart ?? value.length;
		const before = value.slice(0, at);
		const said = /(^|[\s(“"])$/.test(before) ? "@" : " @";
		put(before + said + value.slice(at), at + said.length);
		setFrom(at + said.length - 1);
		list.setAt(0);
		setOpen(true);
	};
	return (
		<span ref={box} className="relative block">
			<span
				className={`${names ? "pb-11" : "pb-2.5"} grid rounded-xl bg-surface text-ink focus-within:outline-2 ${short ? "min-h-24" : "min-h-48"} ${mono ? "font-mono [&_*]:[word-spacing:0]" : ""} ${(wrong ?? setting.wrong) ? "outline-2 outline-failed" : "focus-within:outline-ink-3"}`}
			>
				<span aria-hidden className={`${BOX} pointer-events-none`}>
					{pieces.map(({ at, text, to, lost }) => {
						const inside = open && from >= at && from < at + text.length;
						const shown = inside ? (
							<>
								{text.slice(0, from - at)}
								<span ref={mark} />
								{text.slice(from - at)}
							</>
						) : (
							text
						);
						return to || (lost && !inside) ? (
							<span
								key={at}
								className={`rounded-md ${to ? "bg-pressed text-ink shadow-[0_0_0_3px_var(--pressed)]" : "text-failed-ink underline decoration-2 underline-offset-4"}`}
							>
								{shown}
							</span>
						) : (
							<span key={at}>{shown}</span>
						);
					})}
					{"\u200b"}
				</span>
				<textarea
					ref={area}
					aria-label={label ?? setting.label}
					aria-invalid={wrong ?? setting.wrong}
					aria-autocomplete={names ? "list" : undefined}
					aria-controls={shows ? own : undefined}
					aria-activedescendant={here && `${own}-${here.id}`}
					placeholder={placeholder}
					value={value}
					spellCheck={!mono && !names}
					onChange={(event) => {
						const { value: text, selectionStart } = event.target;
						onChange(text);
						watch(text, selectionStart);
					}}
					onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
					onKeyDown={(event) => {
						if (shows && !event.nativeEvent.isComposing) list.onKey(event);
					}}
					className={`${BOX} resize-none overflow-hidden bg-transparent text-transparent caret-ink outline-none selection:bg-ink/15 placeholder:text-ink-3`}
				/>
			</span>
			{names && (
				<span className="absolute bottom-1.5 left-1.5 flex items-center gap-2">
					<button
						type="button"
						disabled={names.groups.length === 0}
						onPointerDown={(event) => event.preventDefault()}
						onClick={insert}
						className="reach relative flex h-9 items-center gap-2 rounded-lg px-2.5 text-ink-2 text-small transition-colors hover:bg-pressed hover:text-ink disabled:opacity-35"
					>
						<Icon name="AtSign" size="small" />
						{names.groups.length === 0 ? names.none : names.insert}
					</button>
				</span>
			)}
			{shows && (
				<span
					className="enter absolute z-30 block max-h-80 w-88 max-w-full overflow-y-auto rounded-2xl bg-page p-1.5 shadow-(--overlay)"
					style={{ left: spot.x, top: spot.y }}
				>
					<OptionList
						id={own}
						label={names?.label ?? ""}
						list={list}
						chosen={[]}
						onPick={pick}
					/>
				</span>
			)}
		</span>
	);
}
