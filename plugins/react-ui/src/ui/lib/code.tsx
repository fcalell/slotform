import { cn } from "@slotform/ui-core/cn";
import type { Runs } from "@slotform/ui-core/descriptors";
import { valueCut } from "@slotform/ui-core/list-state";
import { CODE_NAME } from "@slotform/ui-core/roster/code";
import { PROSE_CODESPAN } from "@slotform/ui-core/roster/prose";
import { textStrong } from "@slotform/ui-core/roster/text";
import { Fragment, type ReactNode } from "react";
import { boundPieces } from "./bound.ts";

const CUT = "flex min-w-0";
const STEM = "min-w-0 truncate";
const TAIL = "shrink-0";
const SPAN = "inline-block max-w-full align-bottom truncate";
const SPAN_WHOLE = "wrap-anywhere box-decoration-clone";
const SEPARATORS = "/?&=#";
const SEPARATED = new RegExp(`(?<=[${SEPARATORS}])(?=[^${SEPARATORS}\\s])`);
const PIECE = "whitespace-nowrap";

const ADDRESS = /\S*(?:@|:\/\/)\S*/g;
const PARTS = new RegExp(`(?<=[@.${SEPARATORS}])(?=[^@.${SEPARATORS}])`);

/** Text whose addresses and URLs carry a break opportunity after each `@`, dot and run of separators (`<wbr>`, which adds no character to a copy or a selection). Outside the package's exports. */
export function Soft({ text }: { text: string }): ReactNode {
	const out: ReactNode[] = [];
	let at = 0;
	for (const found of text.matchAll(ADDRESS)) {
		out.push(text.slice(at, found.index));
		found[0].split(PARTS).forEach((part, n) => {
			if (n > 0) out.push(<wbr key={`${found.index}-${n}`} />);
			out.push(part);
		});
		at = found.index + found[0].length;
	}
	out.push(text.slice(at));
	return out;
}

function CodeBound(props: { code: string; wraps?: boolean }) {
	return boundPieces(props.code).map((part, at) =>
		at % 2 === 1 ? (
			<span key={at} className={PIECE}>
				{part}
			</span>
		) : props.wraps ? (
			<Soft key={at} text={part} />
		) : (
			part
		),
	);
}

/** A whole value of code with a break opportunity after each run of its path and URL separators (`<wbr>`, which adds no character to a copy or a selection), so a path or a URL wider than its line breaks between segments and a short name moves whole; its box's `wrap-anywhere` breaks inside a segment only where that segment alone is wider than the line, never before a hyphen (`CodeBound`). */
export function CodeWhole(props: { code: string }) {
	return props.code.split(SEPARATED).map((part, at) => (
		<Fragment key={at}>
			{at > 0 ? <wbr /> : null}
			<CodeBound code={part} />
		</Fragment>
	));
}

/** A span of code that is a whole title or meta part of a row: one value in the mono, bare (a machine name in a row is never boxed), cut in its middle to keep its start and its end (`valueCut`: a value with a space is words, cut at its end). */
export function CodeCut(props: { code: string }) {
	const { stem, tail } = valueCut(props.code);
	return (
		<code className={cn(CODE_NAME, CUT)}>
			<span className={STEM}>{stem}</span>
			{tail ? <span className={TAIL}>{tail}</span> : null}
		</code>
	);
}

const ATOM = "inline-block max-w-full";
const ATOM_WHOLE = "wrap-anywhere";
const OPENS = /[([{“‘«]$/;
const CLOSES = /^[)\]}”’».,;:!?]+(?=\s|$)/;
const MARK = "shrink-0";
const MARK_LAST = "shrink-0 self-baseline-last";
const GLUED = "inline-flex max-w-full items-baseline";
const FLEX_CODE = "min-w-0";

/** Runs as one text: words, a `{ quoted }` run in typographic quotes, a `{ strong }` run at strong weight in the meta role, a `{ code }` run in the mono, which never cuts in its middle: boxed in the inline code style inside a sentence (`fit` `span`, the default), bare where the runs are a name, a crumb or a row's line (`fit` `name`); `whole` (a text read whole) wraps a code run inside its one box at its separators (`CodeWhole`) instead of cutting it at its end, and the brackets and the stop that touch a boxed run stay on its line with it. */
export function RunText(props: {
	runs: Runs;
	whole?: boolean;
	fit?: "span" | "name";
	/** A flag in the words keeps its leading hyphens bound (`CodeBound`), and a hyphenated word breaks after a hyphen, never before one, so a title that wraps never starts a line on a hyphen. */
	bound?: boolean;
	/** A string in the words carries a break opportunity after each `@` and dot of an address (`Soft`): for a text that wraps (a title, a name); a text a bar or a badge truncates passes none, so its own cut takes it at its end. */
	wraps?: boolean;
}) {
	const { runs, whole, bound, wraps } = props;
	const boxed = props.fit !== "name";
	const look = boxed ? PROSE_CODESPAN : CODE_NAME;
	const span = boxed
		? whole
			? cn(ATOM, ATOM_WHOLE)
			: SPAN
		: whole
			? SPAN_WHOLE
			: SPAN;
	const marks = runs.map((run, at) => {
		const before = runs[at - 1];
		const after = runs[at + 1];
		if (!boxed || typeof run === "string" || !("code" in run))
			return { open: "", close: "" };
		return {
			open: (typeof before === "string" && OPENS.exec(before)?.[0]) || "",
			close: (typeof after === "string" && CLOSES.exec(after)?.[0]) || "",
		};
	});
	return runs.map((run, at) => {
		if (typeof run === "string") {
			const cut = marks[at - 1]?.close.length ?? 0;
			const end = run.length - (marks[at + 1]?.open.length ?? 0);
			const kept = run.slice(cut, end);
			if (bound)
				return (
					<Fragment key={at}>
						<CodeBound code={kept} wraps={wraps} />
					</Fragment>
				);
			return wraps ? <Soft key={at} text={kept} /> : kept;
		}
		if ("quoted" in run) return `“${run.quoted}”`;
		if ("code" in run) {
			const { open, close } = marks[at] ?? { open: "", close: "" };
			const text = whole ? <CodeWhole code={run.code} /> : run.code;
			if (!open && !close)
				return (
					<code key={at} className={cn(look, span)}>
						{text}
					</code>
				);
			return (
				<span key={at} className={GLUED}>
					{open ? <span className={MARK}>{open}</span> : null}
					<code className={cn(look, span, FLEX_CODE)}>{text}</code>
					{close ? <span className={MARK_LAST}>{close}</span> : null}
				</span>
			);
		}
		return (
			<span key={at} className={textStrong({ role: "meta" })}>
				{run.strong}
			</span>
		);
	});
}
