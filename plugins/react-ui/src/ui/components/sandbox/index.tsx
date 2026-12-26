import type { Ref } from "react";

/** A page of a server that runs its own scripts, in a frame that reaches nothing outside itself. */
export function Sandbox({
	title,
	src,
	ref,
}: {
	/** What it shows, for a screen reader. */
	title: string;
	src: string;
	/** The frame, to send messages to it and to know which messages are its own. */
	ref?: Ref<HTMLIFrameElement>;
}) {
	return (
		<iframe
			ref={ref}
			title={title}
			src={src}
			sandbox="allow-scripts"
			referrerPolicy="no-referrer"
			className="block aspect-16/10 w-full rounded-2xl border-0 bg-white"
		/>
	);
}
