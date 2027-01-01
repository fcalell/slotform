import { decodeHTML, keyed, safeHref } from "@slotform/ui-core/prose";
import { lexer, type Token, type Tokens, walkTokens } from "marked";
import {
	createContext,
	type MouseEvent,
	type ReactNode,
	use,
	useMemo,
} from "react";
import { useCopy } from "../../lib/copy.ts";
import { UiLocale } from "../../lib/locale.ts";
import { Follow } from "../../lib/navigate.ts";
import { ButtonText } from "../button/index.tsx";
import { Cited, CitedContext } from "../cite/index.tsx";
import {
	type LinkQuestion,
	partsOf,
	useAskLink,
} from "../pane/link-question.tsx";
import { Tick } from "../row/index.tsx";
import { Table } from "../table/index.tsx";
import { LINK } from "../text-link/look.ts";

export type { LinkQuestion };

type AskLink = (href: string) => LinkQuestion | undefined;

const AskLinkContext = createContext<AskLink | undefined>(undefined);

function CodeBlock({ name, code }: { name?: string; code: string }) {
	const { labels } = use(UiLocale);
	const [copied, copy] = useCopy();
	return (
		<figure className="rounded-xl bg-surface">
			<figcaption className="flex h-11 items-center justify-between pr-4 pl-4 text-ink-2 text-small @min-[900px]/app:h-10">
				<span className="truncate font-mono [word-spacing:0]">
					{name || labels.text}
				</span>
				<ButtonText
					icon={copied ? "Check" : "Copy"}
					label={copied ? labels.copied : labels.copy}
					onAct={() => copy(code)}
				/>
			</figcaption>
			<pre className="overflow-x-auto px-4 pt-0.5 pb-4 font-mono text-small leading-6 [word-spacing:0]">
				{code}
			</pre>
		</figure>
	);
}

function Outside({
	href,
	words,
	children,
}: {
	href: string;
	words: string;
	children: ReactNode;
}) {
	const questionOf = use(AskLinkContext);
	const ask = useAskLink();
	const onPress = (event: MouseEvent<HTMLAnchorElement>) => {
		if (event.button > 1) return;
		const question = questionOf?.(href);
		if (!question || !ask) return;
		event.preventDefault();
		ask({ ...question, href, link: event.currentTarget });
	};
	const site = partsOf(href)?.site;
	return (
		<>
			<a
				href={href}
				target="_blank"
				rel="noreferrer"
				onClick={onPress}
				onAuxClick={onPress}
				className={`scroll-mb-10 ${LINK}`}
			>
				{children}
			</a>
			{site && words !== site && words !== href && (
				<>
					{" "}
					<span className="wrap-anywhere text-ink-2 text-small">{site}</span>
				</>
			)}
		</>
	);
}

function Go({
	href,
	words,
	children,
}: {
	href: string;
	words: string;
	children: ReactNode;
}) {
	if (href.startsWith("/"))
		return (
			<Follow>
				<a href={href} className={LINK}>
					{children}
				</a>
			</Follow>
		);
	return (
		<Outside href={href} words={words}>
			{children}
		</Outside>
	);
}

function run(token: Token, key: string): ReactNode {
	switch (token.type) {
		case "strong":
			return <strong key={key}>{inline(token.tokens, key)}</strong>;
		case "em":
			return <em key={key}>{inline(token.tokens, key)}</em>;
		case "del":
			return <del key={key}>{inline(token.tokens, key)}</del>;
		case "codespan":
			return (
				<code
					key={key}
					className="rounded-md bg-surface px-1.5 py-0.5 font-mono text-[0.9em] [overflow-wrap:anywhere] [word-spacing:0]"
				>
					{token.text}
				</code>
			);
		case "link": {
			const href = safeHref(token.href);
			const words = inline(token.tokens, key);
			return href ? (
				<Go key={key} href={href} words={token.text}>
					{words}
				</Go>
			) : (
				words
			);
		}
		case "br":
			return <br key={key} />;
		case "image":
		case "escape":
			return token.text;
		case "text":
			return token.tokens ? (
				inline(token.tokens, key)
			) : (
				<Cited key={key}>{decodeHTML(token.text)}</Cited>
			);
		default:
			return token.raw;
	}
}

const inline = (tokens: readonly Token[] | undefined, parent: string) =>
	keyed(tokens ?? [], parent).map(([token, key]) => run(token, key));

function Item({ item, id }: { item: Tokens.ListItem; id: string }) {
	const inside = item.tokens.map((token) =>
		token.type === "paragraph" ? { ...token, type: "text" } : token,
	);
	if (!item.task) return <li>{blocks(inside, id)}</li>;
	return (
		<li className="-ml-5.5 flex list-none gap-3">
			<span className="flex h-6 items-center">
				<Tick on={item.checked === true} />
			</span>
			<span className={item.checked ? "text-ink-2" : ""}>
				{blocks(
					inside.filter(({ type }) => type !== "checkbox"),
					id,
				)}
			</span>
		</li>
	);
}

function blocks(tokens: readonly Token[], parent: string): ReactNode[] {
	return keyed(tokens, parent).map(([token, key]) => {
		switch (token.type) {
			case "space":
				return null;
			case "heading": {
				const { depth, tokens: words } = token as Tokens.Heading;
				return depth < 3 ? (
					<h2 key={key} className="mt-3 font-semibold text-heading first:mt-0">
						{inline(words, key)}
					</h2>
				) : (
					<h3 key={key} className="mt-1 font-semibold first:mt-0">
						{inline(words, key)}
					</h3>
				);
			}
			case "paragraph":
				return <p key={key}>{inline(token.tokens, key)}</p>;
			case "text":
				return inline(token.tokens ?? [token], key);
			case "code":
				return (
					<CodeBlock
						key={key}
						name={(token as Tokens.Code).lang}
						code={token.text}
					/>
				);
			case "blockquote":
				return (
					<blockquote
						key={key}
						className="frame-flow grid grid-cols-1 gap-3 border-pressed border-l-3 pl-4 text-ink-2"
					>
						{blocks((token as Tokens.Blockquote).tokens, key)}
					</blockquote>
				);
			case "list": {
				const { ordered, start, items } = token as Tokens.List;
				const look =
					"grid grid-cols-1 gap-1.5 pl-5.5 marker:text-ink-3 marker:tabular-nums [&_ol]:mt-1.5 [&_ul]:mt-1.5";
				const rows = keyed(items, key).map(([item, id]) => (
					<Item key={id} item={item} id={id} />
				));
				return ordered ? (
					<ol
						key={key}
						start={typeof start === "number" ? start : 1}
						className={`list-decimal ${look}`}
					>
						{rows}
					</ol>
				) : (
					<ul key={key} className={`list-disc ${look}`}>
						{rows}
					</ul>
				);
			}
			case "table": {
				const { header, rows } = token as Tokens.Table;
				const cells = (row: readonly Tokens.TableCell[], id: string) =>
					row.map((cell, column) => inline(cell.tokens, `${id}.${column}`));
				return (
					<Table
						key={key}
						head={cells(header, `${key}.head`)}
						rows={rows.map((row, index) => cells(row, `${key}.${index}`))}
					/>
				);
			}
			case "hr":
				return <hr key={key} className="my-2 border-pressed" />;
			default:
				return <p key={key}>{token.raw}</p>;
		}
	});
}

/** The addresses outside the app that the links of a text go to. */
export function linksIn(text: string): string[] {
	const found = new Set<string>();
	walkTokens(lexer(text), (token) => {
		const href = token.type === "link" ? safeHref(token.href) : undefined;
		if (href && partsOf(href)) found.add(href);
	});
	return [...found];
}

/** Text in Markdown: headings, lists, quotes, code, tables and links. A link that leaves the app shows its site after its words. */
export function Prose({
	text,
	askLink,
	onCite,
}: {
	text: string;
	/** What is asked before a link opens. A link without a question opens at once. The question stands at the foot of the `Pane` or the `TalkPanel` that holds the text. */
	askLink?: AskLink;
	/** Hears the number of a source, such as [2] in the text, when it is pressed. Without it the number stays as text. */
	onCite?: (number: number) => void;
}) {
	const tokens = useMemo(() => lexer(text), [text]);
	return (
		<AskLinkContext value={askLink}>
			<CitedContext value={onCite}>
				<div className="reading-block frame-flow flex flex-col gap-3 text-pretty text-body text-ink">
					{blocks(tokens, "")}
				</div>
			</CitedContext>
		</AskLinkContext>
	);
}
