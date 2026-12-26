import { createContext, use } from "react";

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
	return (
		<button
			type="button"
			aria-label={`Source ${number}`}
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

const NUMBER = /\s?\[(\d{1,3})\]/;

export function Cited({ children }: { children: string }) {
	const onCite = use(CitedContext);
	if (!onCite) return children;
	return children.split(NUMBER).map((part, at) => {
		if (at % 2 === 0) return part;
		const number = Number(part);
		return (
			<Cite
				key={`${at}-${part}`}
				number={number}
				onOpen={() => onCite(number)}
			/>
		);
	});
}
