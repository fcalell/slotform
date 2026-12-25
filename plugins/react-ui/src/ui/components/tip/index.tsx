import type { ReactNode } from "react";

/** A few words that explain what it holds, shown while the pointer is over it. The words are not read aloud, so what it holds has a name of its own. */
export function Tip({ text, children }: { text: string; children: ReactNode }) {
	return (
		<span className="group/tip relative inline-flex">
			{children}
			<span
				aria-hidden
				className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-act px-2.5 py-1.5 font-medium text-on-act text-small group-hover/tip:block"
			>
				{text}
			</span>
		</span>
	);
}
