import { createContext, use } from "react";
import { UiLocale } from "../../lib/locale.ts";

const BOX =
	"inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-md bg-surface text-ink-2 text-small tabular-nums";

/** The number of a source, as the icon of its row. */
export function CiteMark({ number }: { number: number }) {
	return <span className={`${BOX} px-0.5`}>{number}</span>;
}

/** The number of a source inside a text. A press opens the source. */
export function Cite({
	number,
	onOpen,
}: {
	number: number;
	onOpen: () => void;
}) {
	const { labels } = use(UiLocale);
	return (
		<button
			type="button"
			aria-label={labels.source(number)}
			onClick={onOpen}
			className={`${BOX} relative -top-px ml-1 px-1 transition-colors after:absolute after:-inset-x-1 after:-inset-y-2.5 hover:bg-pressed hover:text-ink`}
		>
			{number}
		</button>
	);
}

export const CitedContext = createContext<
	((number: number) => void) | undefined
>(undefined);

const NUMBER = /(\S*)\s?\[(\d{1,3})\]/;

export function Cited({ children }: { children: string }) {
	const onCite = use(CitedContext);
	if (!onCite) return children;
	const parts = children.split(NUMBER);
	return parts.map((part, at) => {
		if (at % 3 === 0) return part;
		if (at % 3 === 2) return null;
		const number = Number(parts[at + 1]);
		return (
			<span key={`${at}-${part}`} className="whitespace-nowrap">
				{part}
				<Cite number={number} onOpen={() => onCite(number)} />
			</span>
		);
	});
}
