import type { LinkAct } from "@slotform/ui-core/descriptors";
import type { ReactNode, Ref } from "react";
import { type Act, useOneAct } from "../../lib/act.ts";
import { follow } from "../../lib/navigate.ts";
import { toast } from "../../lib/toast.ts";

/** What a press does: an act that runs, or a link that goes. */
export type Pressed = Act | LinkAct;

export interface PressProps {
	act: Pressed;
	/** The label is the name alone, and is shown on hover. */
	named?: boolean;
	pressed?: boolean;
	expanded?: boolean;
	submits?: boolean;
	className: string;
	ref?: Ref<HTMLButtonElement>;
	children: ReactNode;
}

const PENDING = "pointer-events-none opacity-35";
const BLOCKED = "opacity-35";

export function Press({
	act,
	named,
	pressed,
	expanded,
	submits,
	className,
	ref,
	children,
}: PressProps) {
	const runs = "href" in act ? undefined : act;
	const acting = useOneAct("toast", runs);
	const pending = acting.pending !== undefined;
	const { label, blocked } = act;
	const say = {
		"aria-label": named ? label : undefined,
		"aria-description": blocked,
		title: blocked ?? (named ? label : undefined),
	};
	if ("href" in act && blocked === undefined)
		return (
			<a {...say} href={act.href} onClick={follow} className={className}>
				{children}
			</a>
		);
	return (
		<button
			{...say}
			ref={ref}
			type={submits ? "submit" : "button"}
			aria-disabled={blocked !== undefined || pending || undefined}
			aria-busy={pending || undefined}
			aria-pressed={pressed}
			aria-expanded={expanded}
			onClick={(event) => {
				if (blocked !== undefined) {
					event.preventDefault();
					toast(blocked, { tone: "idle" });
				} else if (!submits) acting.press(true);
			}}
			className={`${className} ${pending ? PENDING : blocked === undefined ? "" : BLOCKED}`}
		>
			{children}
		</button>
	);
}
