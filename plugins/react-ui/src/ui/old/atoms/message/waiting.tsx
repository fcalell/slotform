import { cn } from "@slotform/ui-core/cn";
import { text } from "@slotform/ui-core/roster/shared";
import { message, STREAM_IN } from "@slotform/ui-core/roster/thread";
import { Painted } from "../../../lib/paint.tsx";

const STACK = "flex flex-col";

/** The waiting shape of a reply that is on its way: the unbubbled reply it becomes, with no author line, one line of paint at the body line height. */
export function WaitingReply({ arrives }: { arrives?: boolean }) {
	return (
		<article
			aria-busy
			className={cn(message({ author: "other" }), STACK, arrives && STREAM_IN)}
		>
			<p className={text({ role: "body" })}>
				<Painted role="phrase" />
			</p>
		</article>
	);
}
