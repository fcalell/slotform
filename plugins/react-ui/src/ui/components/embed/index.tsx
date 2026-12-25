import { IconButton } from "../button/index.tsx";

/** A page that something made, shown in a frame that can run nothing and reach nothing. */
export function Embed({
	title,
	html,
	onOpen,
}: {
	title: string;
	html: string;
	/** Shows it larger, in a pane of its own. Without it the frame fills its place. */
	onOpen?: () => void;
}) {
	return (
		<figure
			className={`relative w-full overflow-hidden rounded-2xl bg-white ${onOpen ? "aspect-16/10" : "h-full min-h-120"}`}
		>
			<iframe
				title={title}
				srcDoc={html}
				sandbox=""
				referrerPolicy="no-referrer"
				className="absolute inset-0 size-full border-0"
			/>
			{onOpen && (
				<span className="absolute top-2 right-2 rounded-xl bg-page shadow-(--overlay)">
					<IconButton icon="Maximize2" label={`Open ${title}`} onAct={onOpen} />
				</span>
			)}
		</figure>
	);
}
