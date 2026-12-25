import { EMBED } from "@slotform/ui-core/roster/embed";
import type { Ref } from "react";
import type { Closed } from "../../../lib/closed.ts";

/** A document of its own inside the page. */
export interface EmbedProps extends Closed {
	/** What the document shows: the frame's accessible name (a short phrase; read aloud, never drawn). */
	title: string;
	/** The document's address. */
	src: string;
	/** Lets the document run its scripts. It stays in an origin of its own either way, with no reach into the page, its storage or its session. */
	scripts?: boolean;
	/** The frame's element, to send its window messages and tell which messages are its own. */
	ref?: Ref<HTMLIFrameElement>;
}

/** A sandboxed document at its container's width, which can open, submit and navigate nothing outside itself and sends no referrer. */
export function Embed({ title, src, scripts, ref }: EmbedProps) {
	return (
		<iframe
			ref={ref}
			title={title}
			src={src}
			sandbox={scripts ? "allow-scripts" : ""}
			referrerPolicy="no-referrer"
			className={EMBED}
		/>
	);
}
