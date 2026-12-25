import { cn } from "@slotform/ui-core/cn";
import type { DiffLine, Hunk } from "@slotform/ui-core/descriptors";
import {
	BOTH,
	type Elision,
	elidedBefore,
	hunkContext,
	hunkKey,
	indented,
	lineHunks,
	lineKey,
	type Numbers,
	numbersAt,
	numbersOf,
	tokenParts,
} from "@slotform/ui-core/line-diff";
import { PAINT_ROWS } from "@slotform/ui-core/paint";
import { useFrame, useSelections } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import { type Datum, isSelection } from "@slotform/ui-core/read";
import {
	DIFF_CODE,
	DIFF_GUTTER,
	DIFF_HANG,
	DIFF_HUNK,
	DIFF_MARK,
	DIFF_MARKS,
	diffLine,
} from "@slotform/ui-core/roster/diff";
import { counted } from "@slotform/ui-core/tokens";
import { Fragment, type ReactNode, useMemo } from "react";
import type { Closed } from "../../../lib/closed.ts";
import { useFits } from "../../../lib/fit.ts";
import { Painted } from "../../../lib/paint.tsx";
import { FrameBody, FrameLine, stillOf } from "../../../lib/read.tsx";
import { CODE_CARD } from "../code/frame.ts";
import { WordDiff } from "./word.tsx";

const TABLE = "w-full border-collapse";
const LINE = "flex min-w-0";
const INDENT = "shrink-0 whitespace-pre";
const HANG = "grow min-w-0 -indent-pad whitespace-pre-wrap";
const CONTEXT = "truncate";
const ELIDED = "\u2506";
const GUTTER = "text-end align-top";
const MARK = "align-top";
const CODE = "w-full align-top";

interface DiffBase extends Closed {
	/** The diff's accessible name, a short phrase. */
	label: string;
}

/** A unified diff, as hunks, or as the two texts it compares, diffed here by line or by word. */
export type DiffProps =
	| (DiffBase & {
			/** The hunks, each its lines (a `header`'s ranges are never drawn: an elided mark parts two hunks, and stands before a first that starts past line 1, with the function git names after the ranges). */
			hunks: Datum<readonly Hunk[]>;
			/** Not with `hunks`. */
			before?: never;
			/** Not with `hunks`. */
			after?: never;
			/** Not with `hunks`. */
			by?: never;
	  })
	| (DiffBase & {
			/** Not with `before` and `after`. */
			hunks?: never;
			/** How the two texts are compared: by line (the default), as a unified diff of code, or by word, as body text that keeps its line breaks with its edit marked in place, a removed run struck through and an added run underlined dotted in the `ok` ink (a cue besides its ground's hue, never a link's line), in a card at the measure. */
			by?: "line" | "word";
			/** The text before the change (text; its lines wrap). */
			before: Datum<string>;
			/** The text after it (text; its lines wrap). */
			after: Datum<string>;
	  });

function Gutters(props: { line?: DiffLine; numbers: Numbers }) {
	return (
		<>
			{props.numbers.before ? (
				<td className={cn(DIFF_GUTTER, GUTTER)}>{props.line?.before}</td>
			) : null}
			{props.numbers.after ? (
				<td className={cn(DIFF_GUTTER, GUTTER)}>{props.line?.after}</td>
			) : null}
			<td className={cn(DIFF_MARK, MARK)}>
				{DIFF_MARKS[props.line?.kind ?? "context"]}
			</td>
		</>
	);
}

function Row(props: {
	line?: DiffLine;
	numbers: Numbers;
	children: ReactNode;
}) {
	return (
		<tr className={diffLine({ kind: props.line?.kind })}>
			<Gutters line={props.line} numbers={props.numbers} />
			<td className={cn(DIFF_CODE, CODE)}>{props.children}</td>
		</tr>
	);
}

function Code(props: { text: string }) {
	const { indent, rest } = indented(props.text);
	return (
		<div className={LINE}>
			{indent === "" ? null : <span className={INDENT}>{indent}</span>}
			<span className={cn(DIFF_HANG, HANG)}>
				{tokenParts(rest).map((part, at) => (
					<Fragment key={at}>
						{at > 0 ? <wbr /> : null}
						{part}
					</Fragment>
				))}
			</span>
		</div>
	);
}

function Elided(props: {
	numbers: Numbers;
	elision: Elision;
	context: string | undefined;
}) {
	const { numbers, elision, context } = props;
	const words = useWords();
	const said =
		elision.lines === undefined
			? words.linesUnshown
			: counted(words.unshownLines, elision.lines);
	return (
		<tr className={diffLine({ kind: "elided" })}>
			{numbers.before ? <td className={DIFF_GUTTER} /> : null}
			{numbers.after ? <td className={DIFF_GUTTER} /> : null}
			<td aria-hidden className={cn(DIFF_MARK, DIFF_HUNK, MARK)}>
				{ELIDED}
			</td>
			<td className={cn(DIFF_CODE, DIFF_HUNK, CODE)}>
				<div className={CONTEXT}>
					{context === undefined ? said : `${said} · ${context}`}
				</div>
			</td>
		</tr>
	);
}

function ElidedBefore(props: {
	hunks: readonly Hunk[];
	at: number;
	numbers: Numbers;
}) {
	const elision = elidedBefore(props.hunks, props.at);
	const hunk = props.hunks[props.at];
	if (elision === undefined || hunk === undefined) return null;
	return (
		<Elided
			numbers={props.numbers}
			elision={elision}
			context={hunkContext(hunk)}
		/>
	);
}

function LineDiff({ label, hunks, before, after }: DiffProps) {
	const [h, b, a] = useSelections([hunks, before, after] as const);
	const frame = useFrame(isSelection(hunks) ? hunks : undefined);
	const painted = h.painted || b.painted || a.painted;
	const hunked = h.painted ? undefined : h.value;
	const from = b.painted ? undefined : b.value;
	const to = a.painted ? undefined : a.value;
	const shown = useMemo(() => {
		if (painted) return [];
		return hunked ?? lineHunks(from as string, to as string);
	}, [painted, hunked, from, to]);
	const [fits, fit] = useFits();
	const numbers = numbersAt(numbersOf(shown), !fits);
	const body = painted ? (
		<div
			ref={fit}
			data-wide=""
			inert
			data-still={stillOf(frame)}
			className={CODE_CARD}
		>
			<table className={TABLE}>
				<tbody>
					{Array.from({ length: PAINT_ROWS }, (_, at) => (
						<Row key={at} numbers={numbersAt(BOTH, !fits)}>
							<div className={LINE}>
								<span className={cn(DIFF_HANG, HANG)}>
									<Painted role="sentence" at={at} />
								</span>
							</div>
						</Row>
					))}
				</tbody>
			</table>
		</div>
	) : (
		<div ref={fit} data-wide="" className={CODE_CARD}>
			<table aria-label={label} className={TABLE}>
				<tbody>
					{shown.map((hunk, at) => (
						<Fragment key={hunkKey(hunk, at)}>
							<ElidedBefore hunks={shown} at={at} numbers={numbers} />
							{hunk.lines.map((line) => (
								<Row key={lineKey(line)} line={line} numbers={numbers}>
									<Code text={line.text} />
								</Row>
							))}
						</Fragment>
					))}
				</tbody>
			</table>
		</div>
	);
	return (
		<FrameBody frame={frame}>
			<FrameLine frame={frame} />
			{body}
		</FrameBody>
	);
}

/** A diff of hunks, or of two texts by line or by word. */
export function Diff(props: DiffProps) {
	return props.by === "word" ? (
		<WordDiff label={props.label} before={props.before} after={props.after} />
	) : (
		<LineDiff {...props} />
	);
}
