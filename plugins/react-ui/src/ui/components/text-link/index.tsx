import { Press, type Pressed } from "../button/press.tsx";
import { LINK } from "./look.ts";

export type TextLinkProps = Pressed;

/** A link inside a running text, such as the name of the series an episode belongs to. */
export function TextLink(act: TextLinkProps) {
	return (
		<Press act={act} className={`text-ink ${LINK}`}>
			{act.label}
		</Press>
	);
}
