import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import type { ReactNode } from "react";
import { Icon } from "../icon/index.tsx";

export interface AccordionProps {
	title: string;
	/** A few words at the end of its line, such as how much of it is done. */
	fact?: ReactNode;
	/** What it holds can wait, such as a part that is finished. */
	quiet?: boolean;
	/** Whether it starts open. */
	opened?: boolean;
	/** Hears each press that opens it, such as to load what it shows. */
	onOpen?: () => void;
	/** Drawn only while it is open. */
	children: ReactNode;
}

/** A framed part of a page that opens in its place, such as one season of a series. */
export function Accordion({
	title,
	fact,
	quiet,
	opened = false,
	onOpen,
	children,
}: AccordionProps) {
	return (
		<Collapsible
			render={<section />}
			defaultOpen={opened}
			onOpenChange={(open) => {
				if (open) onOpen?.();
			}}
			className="sf-frame overflow-hidden"
		>
			{({ open }) => (
				<>
					<CollapsibleTrigger className="frame-inset flex h-12 w-full items-center gap-3 text-left text-body transition-colors hover:bg-surface focus-visible:-outline-offset-4 @min-[900px]/app:h-11">
						<span
							className={`min-w-0 flex-1 truncate font-semibold ${quiet ? "text-ink-2" : "text-ink"}`}
						>
							{title}
						</span>
						<span className="flex shrink-0 items-center gap-1.5 text-ink-2 text-small">
							{fact}
							<span
								className={`-mr-1 transition-transform ${open ? "rotate-180" : ""}`}
							>
								<Icon name="ChevronDown" size="small" line="strong" />
							</span>
						</span>
					</CollapsibleTrigger>
					{open && (
						<CollapsiblePanel>
							<div className="enter row-stack frame-inset frame-rule py-1.5">
								{children}
							</div>
						</CollapsiblePanel>
					)}
				</>
			)}
		</Collapsible>
	);
}
