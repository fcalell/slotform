import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@slotform/ui-core/cn";
import { ReasonHostContext, usePressed } from "@slotform/ui-core/react/reason";
import { useTouched } from "@slotform/ui-core/react/touched";
import {
	type ButtonAct,
	type ButtonFit,
	button,
} from "@slotform/ui-core/roster/button";
import { buttonLabel } from "@slotform/ui-core/roster/shared";
import { use } from "react";
import {
	BLOCKED,
	BOX,
	FADE_IN,
	FADE_OUT,
	type Handed,
	LABEL,
	PRESS,
} from "../../atoms/button/look.ts";
import { Reason } from "../../atoms/button/reason.tsx";
import { CountBase } from "../../atoms/count/base.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import { Spinner } from "../../atoms/spinner/index.tsx";
import { useAct } from "../../lib/act.ts";
import { ActInert, endSubmit, SubmitContext } from "../../lib/form.ts";
import { PAINT_CONTROL } from "../../lib/paint.tsx";
import type { ButtonAttemptProps } from "./index.tsx";

const STACK =
	"flex flex-col items-start gap-gap min-w-0 max-w-full *:max-w-full";
const GLYPH = "shrink-0";
const PENDING = "opacity-0";
const HIDDEN = "invisible";
const SPINNER_LAYER =
	"absolute inset-0 flex items-center justify-center rounded-[inherit]";

const FILL_PENDING: Record<ButtonAct, string> = {
	primary: "bg-act-accent-pending",
	danger: "bg-act-danger-pending",
	secondary: "",
	destructive: "",
	quiet: "",
};

const LABEL_BLOCKED: Record<ButtonAct, string> = {
	primary: "text-ink-meta",
	danger: "text-ink-meta",
	secondary: "text-ink-disabled",
	destructive: "text-ink-disabled",
	quiet: "text-ink-disabled",
};

function lookOf(kind: ButtonAct, pending: boolean, muted: boolean): string {
	if (pending) return "";
	if (muted) return BLOCKED[kind];
	return PRESS[kind];
}

/** The act every Button renders; it holds its own attempt: inert and `aria-busy` at the press, the pending look after `tuned.actDelay`, a rejection drawn in a failed toast with Retry. */
export function ButtonBase({
	act,
	fit,
	icon,
	label,
	count,
	wait,
	onAct,
	confirm,
	done,
	to,
	sheet,
	blocked,
	painted,
	pending: given,
	line,
	tabIndex,
	onClick,
	...handed
}: Omit<ButtonAttemptProps, "href" | "glyph" | "fit"> &
	Handed & {
		fit?: ButtonFit;
		painted?: boolean;
		pending?: boolean;
		line?: boolean;
		/** `-1` where the act's host holds the tab stop (a tree's row); absent, the act keeps Base UI's own. */
		tabIndex?: -1;
	}) {
	const kind = act ?? "primary";
	const muted = !painted && blocked !== undefined;
	const { touched } = useTouched();
	const host = use(ReasonHostContext);
	const submits = use(SubmitContext);
	const acting = useAct(line && !host ? "line" : "toast");
	const pending = given === true || acting.pending !== undefined;
	const waiting = wait !== undefined && wait > 0;
	const inert = (use(ActInert) || waiting) && !pending;
	const [pressed, keep] = usePressed(blocked);
	const said = muted && (pressed || touched);
	const look = painted ? PAINT_CONTROL : lookOf(kind, pending, muted || inert);
	const labelLook = pending
		? FADE_OUT
		: (muted || inert) && LABEL_BLOCKED[kind];
	const press = () => {
		if (inert || pending) return;
		if (muted) {
			if (host) host();
			else keep();
		} else if (given === undefined)
			acting.attempt(true, {
				onAct: () => onAct?.(),
				label,
				destructive: kind === "destructive" || kind === "danger",
				confirm,
				done,
				to,
				sheet,
			});
		else onAct?.();
	};
	const face = (
		<BaseButton
			{...handed}
			disabled={pending}
			focusableWhenDisabled
			type={submits ? "submit" : "button"}
			aria-disabled={pending || muted || inert || undefined}
			aria-busy={pending || undefined}
			inert={painted || undefined}
			{...(tabIndex === undefined ? {} : { tabIndex })}
			onClick={(event) => {
				onClick?.(event);
				endSubmit(submits, event);
				press();
			}}
			className={cn(button({ act: kind, fit }), BOX, look)}
		>
			{icon ? (
				<span className={cn(GLYPH, pending && FADE_OUT, painted && HIDDEN)}>
					<Icon name={icon} fit="control" />
				</span>
			) : null}
			<span
				className={cn(
					buttonLabel({ act: kind }),
					LABEL,
					labelLook,
					painted && HIDDEN,
				)}
			>
				{label}
			</span>
			{wait !== undefined ? (
				<span
					className={cn(
						GLYPH,
						!waiting && PENDING,
						pending && FADE_OUT,
						painted && HIDDEN,
					)}
				>
					<CountBase value={wait} inAct />
				</span>
			) : count !== undefined ? (
				<span className={cn(GLYPH, pending && FADE_OUT, painted && HIDDEN)}>
					<CountBase value={count} inAct />
				</span>
			) : null}
			{pending ? (
				<span className={cn(SPINNER_LAYER, FILL_PENDING[kind], FADE_IN)}>
					<Spinner />
				</span>
			) : null}
		</BaseButton>
	);
	if (host) return face;
	if (muted) {
		return (
			<div className={STACK}>
				{face}
				<Reason shown={said}>{blocked}</Reason>
			</div>
		);
	}
	if (!line) return face;
	const under = acting.line;
	return (
		<div className={STACK}>
			{face}
			<Reason
				shown={under !== undefined}
				failed={acting.holds || acting.pending === undefined}
			>
				{under ?? ""}
			</Reason>
		</div>
	);
}
