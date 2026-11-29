import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@slotform/ui-core/cn";
import type { Attachment } from "@slotform/ui-core/descriptors";
import { useWords } from "@slotform/ui-core/react/words";
import { REMOVE_HIT } from "@slotform/ui-core/roster/chip";
import { ANSWER, BLOCK_IN } from "@slotform/ui-core/roster/shared";
import {
	IMAGE_REMOVE,
	IMAGE_REMOVE_DISC,
	MESSAGE_ATTACHMENTS,
} from "@slotform/ui-core/roster/thread";
import type { ReactNode, RefObject } from "react";
import { useRef } from "react";
import { Icon } from "../../atoms/icon/index.tsx";
import { CHIP_LINES } from "../../lib/chip-lines.ts";
import { Chip } from "../chip/index.tsx";
import { Image } from "../image/index.tsx";

const ROW = "flex flex-wrap items-start max-w-full";
const END = "justify-end";
const ITEM = "relative flex min-w-0";
const HIT =
	"group absolute top-0 end-0 flex items-center justify-center focus-visible:-outline-offset-2";
const DISC = "flex overflow-hidden";
const WASH = `flex grow items-center justify-center text-ink-meta ${ANSWER} group-hover:bg-wash-hover group-active:bg-wash-press`;

function Item(props: { removable: boolean; children: ReactNode }) {
	return (
		<div className={cn(ITEM, props.removable && BLOCK_IN)}>
			{props.children}
		</div>
	);
}

export function Attachments(props: {
	attachments: readonly Attachment[];
	end?: boolean;
	onRemove?: (id: string) => void;
	fallback?: RefObject<HTMLElement | null>;
}) {
	const { attachments, end, onRemove, fallback } = props;
	const words = useWords();
	const row = useRef<HTMLDivElement>(null);
	const remove = (id: string, index: number) => {
		const items = row.current?.children;
		const near = items?.[index + 1] ?? items?.[index - 1];
		const next = [...(near?.querySelectorAll("button") ?? [])].at(-1);
		onRemove?.(id);
		(next ?? fallback?.current)?.focus();
	};
	return (
		<div
			ref={row}
			className={cn(MESSAGE_ATTACHMENTS, ROW, CHIP_LINES, end && END)}
		>
			{attachments.map((attachment, index) => (
				<Item key={attachment.id} removable={onRemove !== undefined}>
					{attachment.src ? (
						<>
							<Image src={attachment.src} alt={attachment.name} fit="thumb" />
							{onRemove ? (
								<BaseButton
									aria-label={`${words.remove} ${attachment.name}`}
									onClick={() => remove(attachment.id, index)}
									className={cn(IMAGE_REMOVE, HIT)}
								>
									<span className={cn(REMOVE_HIT, IMAGE_REMOVE_DISC, DISC)}>
										<span className={WASH}>
											<Icon name="X" fit="meta" />
										</span>
									</span>
								</BaseButton>
							) : null}
						</>
					) : (
						<Chip
							family="neutral"
							label={attachment.name}
							onRemove={onRemove && (() => remove(attachment.id, index))}
						/>
					)}
				</Item>
			))}
		</div>
	);
}
