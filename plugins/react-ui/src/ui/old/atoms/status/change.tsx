import { cn } from "@slotform/ui-core/cn";
import type { ChangeKind } from "@slotform/ui-core/descriptors";
import { CHANGE_GLYPH } from "@slotform/ui-core/list-state";
import { useWords } from "@slotform/ui-core/react/words";
import { changeMark } from "@slotform/ui-core/roster/status";
import { Named } from "../button/glyph.tsx";
import { IconBase } from "../icon/index.tsx";

const BOX = "flex shrink-0 items-center justify-center";
const NAMED = "relative pointer-events-auto touch:pointer-events-none";

/** Where a row, a fact or a field stands in a change set: its kind's glyph in the kind's ink in a lane one icon wide, named by the kind's word (its accessible name and tooltip). */
export function ChangeMark(props: { kind: ChangeKind }) {
	const { kind } = props;
	const words = useWords();
	return (
		<Named label={words[kind]}>
			<span
				role="img"
				aria-label={words[kind]}
				className={cn(changeMark({ kind }), BOX, NAMED)}
			>
				<IconBase name={CHANGE_GLYPH[kind]} fit="meta" stroke="mark" />
			</span>
		</Named>
	);
}
