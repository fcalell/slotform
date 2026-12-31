import {
	createTriggerMenuController,
	TriggerMenu,
	TriggerMenuContent,
	TriggerMenuGroup,
	TriggerMenuGroupLabel,
	TriggerMenuInput,
	TriggerMenuItem,
	TriggerMenuList,
	TriggerMenuStatus,
	textFieldAdapter,
} from "@ui-sdk/react/trigger-menu";
import { type ComponentProps, useCallback, useState } from "react";
import { choiceKey, OPTION, Option, ranked } from "../../lib/options.tsx";
import { usePanel } from "../../lib/portal.ts";
import { Icon } from "../icon/index.tsx";
import type { PickGroup } from "../pick/index.tsx";
import { useSetting } from "../setting/index.tsx";

const BOX =
	"[grid-area:1/1] min-w-0 whitespace-pre-wrap break-words px-3 pt-2.5 text-body";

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
	const [controller] = useState(createTriggerMenuController);
	const anchor = useCallback(
		(area: HTMLTextAreaElement) => {
			const match = controller.getMatch();
			if (match) return textFieldAdapter(area).rectAt(match.start) ?? undefined;
		},
		[controller],
	);
	const {
		trigger: area,
		ref,
		container,
	} = usePanel<HTMLTextAreaElement>(anchor);
	const setting = useSetting();
	const [from, setFrom] = useState<number>();
	const bind = useCallback(
		(input: HTMLTextAreaElement | null) => {
			area.current = input;
			if (focus) input?.focus({ preventScroll: true });
		},
		[area, focus],
	);
	const pieces = (names?.piecesOf ?? WHOLE)(value);
	const insert = () => {
		const target = area.current;
		if (!target) return;
		target.focus();
		const at = target.selectionStart;
		if (!/(^|[\s(“"])$/.test(value.slice(0, at))) controller.insert(" ");
		void controller.open({ trigger: "@" });
	};
	const field = {
		ref: bind,
		"aria-label": label ?? setting.label,
		"aria-invalid": wrong ?? setting.wrong,
		placeholder,
		value,
		spellCheck: !mono && !names,
		onChange: (event) => onChange(event.currentTarget.value),
		className: `${BOX} resize-none overflow-hidden bg-transparent text-transparent caret-ink outline-none selection:bg-ink/15 placeholder:text-ink-3`,
	} satisfies ComponentProps<"textarea">;
	const input = names ? (
		<TriggerMenuInput
			{...field}
			render={({ onKeyDown, ...props }: ComponentProps<"textarea">) => (
				<textarea
					{...props}
					onKeyDown={(event) => {
						if (choiceKey(event.nativeEvent)) onKeyDown?.(event);
					}}
				/>
			)}
		/>
	) : (
		<textarea {...field} />
	);
	const content = (
		<span className="relative block">
			<span
				className={`${names ? "pb-11" : "pb-2.5"} grid rounded-xl bg-surface text-ink focus-within:outline-2 ${short ? "min-h-24" : "min-h-48"} ${mono ? "font-mono [&_*]:[word-spacing:0]" : ""} ${(wrong ?? setting.wrong) ? "outline-2 outline-failed" : "focus-within:outline-ink-3"}`}
			>
				<span aria-hidden className={`${BOX} pointer-events-none`}>
					{pieces.map(({ at, text, to, lost }) => {
						const inside =
							from !== undefined && from >= at && from < at + text.length;
						return to || (lost && !inside) ? (
							<span
								key={at}
								className={`rounded-md ${to ? "bg-pressed text-ink shadow-[0_0_0_3px_var(--pressed)]" : "text-failed-ink underline decoration-2 underline-offset-4"}`}
							>
								{text}
							</span>
						) : (
							<span key={at}>{text}</span>
						);
					})}
					{"\u200b"}
				</span>

				{input}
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
		</span>
	);
	if (!names) return content;
	return (
		<TriggerMenu
			controller={controller}
			container={container}
			triggers={[
				{
					char: "@",
					boundary: "anywhere",
					spaces: true,
					pattern: /[^@\n]/,
					maxLength: 30,
					filter: false,
				},
			]}
			onOpenChange={(open, details) => {
				const match = controller.getMatch();
				if (
					open &&
					match &&
					!/(^|[\s(“"])$/.test(area.current?.value.slice(0, match.start) ?? "")
				) {
					details.cancel();
					return;
				}
				setFrom(open ? match?.start : undefined);
			}}
			onSelect={(id, details) => {
				const name = names.labelOf(id);
				if (name === undefined) {
					details.preventDefault();
					return;
				}
				const after = value.slice(details.match.end);
				details.insert(`@${name}${/^[\s.,:;!?)]/.test(after) ? "" : " "}`);
			}}
		>
			{content}
			<TriggerMenuContent
				ref={ref}
				sideOffset={4}
				className="enter z-30 max-h-[min(20rem,var(--available-height))] w-88 max-w-(--available-width) overflow-y-auto rounded-2xl bg-page p-1.5 shadow-(--overlay)"
			>
				<TriggerMenuList aria-label={names.label}>
					{({ query }) => {
						const groups = ranked(names.groups, query);
						const first = groups
							.flatMap((group) => group.options)
							.find((one) => !one.locked);
						return groups.map(({ title, options }) => (
							<TriggerMenuGroup key={title ?? ""} className="not-first:mt-2">
								{title && (
									<TriggerMenuGroupLabel className="px-3 pt-1 pb-0.5 text-ink-3 text-small">
										{title}
									</TriggerMenuGroupLabel>
								)}
								{options.map((one) => (
									<TriggerMenuItem
										key={`${one === first}:${one.id}`}
										value={one.id}
										label={one.title}
										disabled={one.locked}
										className={OPTION}
									>
										<Option one={one} />
									</TriggerMenuItem>
								))}
							</TriggerMenuGroup>
						));
					}}
				</TriggerMenuList>
			</TriggerMenuContent>
			<TriggerMenuStatus className="sr-only" />
		</TriggerMenu>
	);
}
