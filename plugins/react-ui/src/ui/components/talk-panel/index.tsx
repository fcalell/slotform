import { type ReactNode, useLayoutEffect, useRef } from "react";
import { IconButton } from "../button/index.tsx";
import { type Leading, leadingOf } from "../icon/index.tsx";

export interface TalkPanelProps {
	icon: Leading;
	/** Who answers. */
	who: string;
	/** Where they work, such as the piece of work that they do. */
	role?: string;
	/** The menu of the conversation. */
	menu?: ReactNode;
	/** How many messages it has. A new one shows itself. */
	count: number;
	whole: boolean;
	onWhole: (whole: boolean) => void;
	onClose: () => void;
	/** The field in which a message is written. */
	composer: ReactNode;
	/** The messages, or a line that they are loading. */
	children?: ReactNode;
}

/** A conversation at the foot of the pane it is about. It grows to half of the pane, and can fill it. */
export function TalkPanel({
	icon,
	who,
	role,
	menu,
	count,
	whole,
	onWhole,
	onClose,
	composer,
	children,
}: TalkPanelProps) {
	const list = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const box = list.current;
		if (count) box?.scrollTo({ top: box.scrollHeight });
	}, [count]);
	return (
		<section
			aria-label={`Conversation with ${who}`}
			onKeyDown={(event) => {
				if (event.key !== "Escape" || event.defaultPrevented) return;
				if (!event.currentTarget.contains(event.target as Node)) return;
				event.stopPropagation();
				onClose();
			}}
			className={`flex min-h-0 flex-col rounded-2xl bg-surface ${whole ? "flex-1" : ""}`}
		>
			<div className="flex h-12 shrink-0 items-center gap-3 pr-1.5 pl-4 text-small">
				<span className="relative top-px flex h-6 w-4.5 shrink-0 items-center justify-center text-ink-2">
					{leadingOf(icon)}
				</span>
				<h2 className="min-w-0 flex-1 truncate text-ink-2">
					<span className="font-semibold text-ink">{who}</span>
					{role && ` in ${role}`}
				</h2>
				<span className="inset flex">
					{menu}
					{children && (
						<IconButton
							icon={whole ? "Minimize2" : "Maximize2"}
							label={whole ? "Make it smaller" : "Fill the pane"}
							onAct={() => onWhole(!whole)}
						/>
					)}
					<IconButton icon="X" label="Close" onAct={onClose} />
				</span>
			</div>
			{children && (
				<div
					ref={list}
					className={`inset min-h-0 overflow-y-auto px-4 pt-1 pb-4 ${whole ? "flex-1" : ""}`}
				>
					{children}
				</div>
			)}
			{whole && !children && <div className="flex-1" />}
			<div className="inset p-1.5 pt-0">{composer}</div>
		</section>
	);
}
