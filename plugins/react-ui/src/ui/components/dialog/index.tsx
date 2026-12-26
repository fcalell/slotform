import { AlertDialog } from "@base-ui/react/alert-dialog";
import { type ReactNode, use } from "react";
import { PortalContainer } from "../../lib/portal.ts";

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
	const container = use(PortalContainer);
	return (
		<AlertDialog.Root open onOpenChange={(open) => !open && onClose()}>
			<AlertDialog.Portal container={container}>
				<AlertDialog.Backdrop className="absolute inset-0 z-30 bg-black/40" />
				<AlertDialog.Viewport className="absolute inset-0 z-30 flex items-center justify-center p-6">
					<AlertDialog.Popup
						aria-label={label}
						className="enter relative w-full max-w-110 rounded-3xl bg-page p-7 shadow-2xl outline-none"
					>
						<h2 className="flex items-center gap-3 font-semibold text-ink text-lead">
							{title}
						</h2>
						<div className="mt-2 mb-6 grid gap-4 text-pretty text-body text-ink-2">
							{children}
						</div>
						{foot}
					</AlertDialog.Popup>
				</AlertDialog.Viewport>
			</AlertDialog.Portal>
		</AlertDialog.Root>
	);
}
