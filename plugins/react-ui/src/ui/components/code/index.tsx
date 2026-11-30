import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@slotform/ui-core/cn";
import type { Run, Runs } from "@slotform/ui-core/descriptors";
import { useSelections } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import { type Datum, paints } from "@slotform/ui-core/read";
import {
	CODE_ACT,
	CODE_FOLD,
	CODE_HEAD,
	CODE_UNDER_HEAD,
	codeText,
} from "@slotform/ui-core/roster/code";
import { PRESS_WASH, text } from "@slotform/ui-core/roster/shared";
import { lineBox } from "@slotform/ui-core/roster/text";
import { partRuns, partText } from "@slotform/ui-core/runs";
import { counted, named } from "@slotform/ui-core/tokens";
import { useId, useState } from "react";
import { IconButtonBase } from "../../atoms/button/glyph.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import type { Closed } from "../../lib/closed.ts";
import { CodeWhole, RunText } from "../../lib/code.tsx";
import { useCopy } from "../../lib/copy.ts";
import { PaintedLines } from "../../lib/paint.tsx";
import { CODE_CARD } from "./frame.ts";

const HEAD = "flex items-center";
const TITLE = "grow min-w-0 truncate";
const BODY = "flex min-w-0";
const FOCUS =
	"in-data-[modality=keyboard]:focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";
const TEXT = cn("whitespace-pre-wrap", FOCUS);
const TEXT_BESIDE = "grow min-w-0";
const ACT = "shrink-0";
const LINE = "flex items-center h-lh";
const ACTS = "gap-gap";
const FOLD = cn("flex items-center w-full", PRESS_WASH, FOCUS);

/** Text a machine reads, in mono, whole. */
export interface CodeProps extends Closed {
	/** The text, its lines split on newlines (text; wraps at any width). A selection paints `PAINT_ROWS` lines until its read lands. */
	text: Datum<string>;
	/** What the text is (a file's name, the tool it goes into), in a head over it; it names the text and its acts (a short phrase; truncates). A command or a machine name is a `{ code }` run, in the mono. */
	title?: Run | Runs;
	/** Shows only the last lines, this many, behind an act that reveals the earlier ones. */
	tail?: number;
	/** Adds the copy act, named by the title (else by the download's file, else just Copy): in the head with a title, else in a column beside the first line. */
	copy?: boolean;
	/** Adds the download act, saving the text as a file of this name (`recovery-codes.txt`), named by the title (else by the file): after the copy act, in the same place. */
	download?: string;
}

function DownloadAct(props: {
	name?: string;
	text: string;
	file: string;
	painted: boolean;
}) {
	const words = useWords();
	return (
		<IconButtonBase
			inset
			painted={props.painted}
			icon="Download"
			label={named(words.download, props.name)}
			onClick={() => {
				const url = URL.createObjectURL(
					new Blob([props.text], { type: "text/plain" }),
				);
				const link = document.createElement("a");
				link.href = url;
				link.download = props.file;
				link.click();
				setTimeout(() => URL.revokeObjectURL(url));
			}}
		/>
	);
}

function CopyAct(props: { name?: string; text: string; painted: boolean }) {
	const words = useWords();
	const [done, copy] = useCopy();
	return (
		<IconButtonBase
			inset
			painted={props.painted}
			icon={done ? "Check" : "Copy"}
			label={done ? words.copied : named(words.copy, props.name)}
			onClick={() => copy(props.text)}
		/>
	);
}

/** Mono at the code role in the frame Code, Diff share; keeps its line breaks and wraps a long line at any width, never scrolling sideways: a path or a URL breaks after its slashes and query signs first, a flag keeps its hyphens bound. */
export function Code({
	text: datum,
	title: titled,
	tail,
	copy,
	download,
}: CodeProps) {
	const title =
		titled === undefined ? undefined : partText(titled) || undefined;
	const [drawn] = useSelections([datum] as const);
	const painted = paints(drawn);
	const source = drawn.painted ? "" : drawn.value;
	const words = useWords();
	const id = useId();
	const [textNode, setTextNode] = useState<HTMLPreElement | null>(null);
	const [unfolded, setUnfolded] = useState(false);
	const name = title ?? words.code;
	const actName = title ?? download;
	const acts = (
		<>
			{copy ? <CopyAct name={actName} text={source} painted={painted} /> : null}
			{download ? (
				<DownloadAct
					name={actName}
					text={source}
					file={download}
					painted={painted}
				/>
			) : null}
		</>
	);
	const head =
		titled && title ? (
			<div className={cn(CODE_HEAD, HEAD)}>
				<span className={cn(text({ role: "meta" }), TITLE)}>
					<RunText runs={partRuns(titled)} fit="name" />
				</span>
				{acts}
			</div>
		) : null;
	const lines = painted ? [] : source.split("\n");
	const hidden =
		tail !== undefined && !unfolded ? Math.max(0, lines.length - tail) : 0;
	const shown = hidden > 0 ? lines.slice(hidden) : lines;
	const underHead = title && CODE_UNDER_HEAD;
	const beside = (copy === true || download !== undefined) && !title;
	const fold =
		hidden > 0 ? (
			<BaseButton
				aria-expanded={false}
				aria-controls={id}
				onClick={() => {
					textNode?.focus();
					setUnfolded(true);
				}}
				className={cn(CODE_FOLD, underHead, FOLD)}
			>
				<Icon name="ChevronUp" fit="meta" />
				<span className={text({ role: "meta" })}>
					{counted(words.earlierLines, hidden)}
				</span>
			</BaseButton>
		) : null;
	const body = (
		// biome-ignore lint/a11y/useSemanticElements: a named text, not a form's fieldset
		<pre
			ref={setTextNode}
			id={id}
			tabIndex={-1}
			role="group"
			aria-label={name}
			className={cn(
				text({ role: "code" }),
				codeText({ act: beside ? "beside" : "none" }),
				!fold && underHead,
				TEXT,
				beside && TEXT_BESIDE,
			)}
		>
			<code>
				{painted ? (
					<PaintedLines between={"\n"} />
				) : (
					<CodeWhole code={shown.join("\n")} />
				)}
			</code>
		</pre>
	);
	if (drawn.painted && !painted) return null;
	return (
		<div data-wide="" inert={painted || undefined} className={CODE_CARD}>
			{head}
			{fold}
			{beside ? (
				<div className={BODY}>
					{body}
					<span className={cn(CODE_ACT, ACT)}>
						<span className={cn(lineBox({ role: "code" }), LINE, ACTS)}>
							{acts}
						</span>
					</span>
				</div>
			) : (
				body
			)}
		</div>
	);
}
