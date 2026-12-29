import {
	AlertDialog,
	AlertDialogBackdrop,
	AlertDialogContent,
} from "@ui-sdk/react/alert-dialog";
import { type ReactNode, use, useRef } from "react";
import { Measure, Parent, usePanel } from "../../lib/portal.ts";

/** A question over the whole app, which waits for an answer. It stands inside a `Shell`. */
export function Dialog({
	label,
	title,
	children,
	foot,
	onClose,
}: {
	/** What it is about, for a screen reader. */
	label: string;
	title: ReactNode;
	children: ReactNode;
	/** The answers, as `Actions`. */
	foot: ReactNode;
	/** Hears Escape. It does what the button that changes nothing does. */
	onClose: () => void;
}) {
	const { container, ref, panel } = usePanel();
	const limit = use(Measure) ? "" : "max-h-[calc(100%-3rem)] overflow-y-auto";
	const answers = useRef<HTMLDivElement>(null);
	return (
		<AlertDialog
			container={container}
			open
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
		>
			<AlertDialogBackdrop className="fixed inset-0 z-30 bg-black/40" />
			<AlertDialogContent
				ref={ref}
				aria-label={label}
				initialFocus={() =>
					answers.current?.querySelector<HTMLElement>(
						"button:not([disabled]),a[href]",
					)
				}
				className={`enter fixed inset-0 z-30 m-auto h-fit w-[calc(100%-3rem)] max-w-110 rounded-3xl bg-page p-7 shadow-2xl outline-none ${limit}`}
			>
				<Parent value={panel}>
					<h2 className="flex items-center gap-3 font-semibold text-ink text-lead">
						{title}
					</h2>
					<div className="mt-2 mb-6 grid gap-4 text-pretty text-body text-ink-2">
						{children}
					</div>
					<div ref={answers} className="contents">
						{foot}
					</div>
				</Parent>
			</AlertDialogContent>
		</AlertDialog>
	);
}
