import { Fragment, type ReactNode } from "react";
import { leadingOf } from "../icon/index.tsx";
import type { Places, RowProps } from "./index.tsx";
export const LINE =
	"-mx-3 flex w-[calc(100%+1.5rem)] gap-3 rounded-xl px-3 text-left text-body transition-colors";

export const WEIGHTS = {
	strong: "font-semibold text-ink",
	plain: "text-ink",
	quiet: "text-ink-2",
};

export const TELLS = {
	pressing: "font-semibold text-stone-ink",
	good: "text-done-ink",
	bad: "font-semibold text-failed-ink",
};

/** The place of an icon at the start of a line, as wide in every row. */
export function Slot({ children }: { children: ReactNode }) {
	return (
		<span className="relative top-px flex h-6 w-4.5 shrink-0 items-center justify-center text-ink-2">
			{children}
		</span>
	);
}

const lettersOf =
	(find: string): Places =>
	(text) => {
		const at =
			find === "" ? -1 : text.toLowerCase().indexOf(find.toLowerCase());
		return at === -1 ? [] : [{ at, length: find.length }];
	};

function Marked({ text, find }: { text: string; find: string | Places }) {
	const places = (typeof find === "string" ? lettersOf(find) : find)(text);
	const last = places.at(-1);
	if (!last) return text;
	return (
		<>
			{places.map(({ at, length }, index) => {
				const before = places[index - 1];
				return (
					<Fragment key={at}>
						{text.slice(before ? before.at + before.length : 0, at)}
						<mark className="bg-transparent font-semibold text-ink">
							{text.slice(at, at + length)}
						</mark>
					</Fragment>
				);
			})}
			{text.slice(last.at + last.length)}
		</>
	);
}

export function Body({
	icon,
	title,
	tag,
	line,
	find = "",
	fact,
	weight = "plain",
	tell,
	end,
}: Omit<RowProps, "next"> & { end?: ReactNode }) {
	return (
		<>
			<Slot>{leadingOf(icon)}</Slot>
			<span className="flex min-w-0 flex-1 items-start gap-3">
				<span className="min-w-0 flex-1">
					<span className="flex items-center gap-2">
						<span className={`truncate ${WEIGHTS[weight]}`}>
							<Marked text={title} find={find} />
						</span>
						{tag}
					</span>
					{line && (
						<span className="wrap-anywhere line-clamp-2 text-pretty text-ink-2 text-small">
							<Marked text={line} find={find} />
						</span>
					)}
				</span>
				<span
					className={`relative top-px flex h-6 max-w-3/5 shrink-0 items-center gap-1 text-small tabular-nums ${tell ? TELLS[tell] : "text-ink-2"}`}
				>
					{typeof fact === "string" ? (
						<span className="min-w-0 truncate">{fact}</span>
					) : (
						fact
					)}
					{end}
				</span>
			</span>
		</>
	);
}

export const ROW = `${LINE} min-h-11 items-start py-2.5 @min-[900px]/app:min-h-10 @min-[900px]/app:py-2`;
