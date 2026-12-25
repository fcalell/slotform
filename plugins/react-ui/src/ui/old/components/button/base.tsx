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
import { useOneAct } from "../../../lib/act.ts";
import { ActInert, endSubmit, SubmitContext } from "../../../lib/form.ts";
import { PAINT_CONTROL } from "../../../lib/paint.tsx";
import {
	BOX,
	FADE_IN,
	FADE_OUT,
	type Handed,
	LABEL,
	LOOK,
} from "../../atoms/button/look.ts";
import { Reason } from "../../atoms/button/reason.tsx";
import { CountBase } from "../../atoms/count/base.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import { Spinner } from "../../atoms/spinner/index.tsx";
import type { ButtonAttemptProps } from "./index.tsx";

const STACK =
	"flex flex-col items-start gap-gap min-w-0 max-w-full *:max-w-full";
const GLYPH = "shrink-0";
const HIDDEN = "invisible";
const SPINNER_LAYER =
	"absolute inset-0 flex items-center justify-center rounded-[inherit]";

function lookOf(
	look: (typeof LOOK)[ButtonAct],
	pending: boolean,
	muted: boolean,
): string {
	if (pending) return "";
	if (muted) return look.blocked;
	return look.press;
}

/** The act every Button renders; it holds its own attempt: inert and `aria-busy` at the press, the pending look after `tuned.actDelay`, a rejection drawn in a failed toast with what its outcome allows. */
export function ButtonBase({
	act,
	fit,
	icon,
	label,
	count,
	onAct,
	send,
	confirm,
	done,
	to,
	close,
	sheet,
	urgent,
	subject,
	blocked,
	painted,
	pending: given,
	line,
	onClick,
	...handed
}: Omit<ButtonAttemptProps, "href" | "glyph" | "fit" | "blocked"> &
	Handed & {
		fit?: ButtonFit;
		blocked?: string;
		painted?: boolean;
		pending?: boolean;
		line?: boolean;
	}) {
	const kind = act ?? "primary";
	const look = LOOK[kind];
	const { touched } = useTouched();
	const host = use(ReasonHostContext);
	const submits = use(SubmitContext);
	const acting = useOneAct(line && !host ? "line" : "toast", {
		onAct,
		send,
		label,
		destructive: kind === "destructive" || kind === "danger",
		confirm,
		done,
		to,
		close,
		sheet,
		urgent,
		subject,
		blocked,
	});
	const waits =
		line && !host
			? undefined
			: acting.pending !== undefined
				? acting.line
				: undefined;
	const reasoned = blocked ?? waits;
	const muted = !painted && reasoned !== undefined;
	const pending =
		given === true || (acting.pending !== undefined && waits === undefined);
	const inert = use(ActInert) && !pending;
	const [pressed, keep] = usePressed(blocked);
	const said = muted && (pressed || touched);
	const faceLook = painted
		? PAINT_CONTROL
		: lookOf(look, pending, muted || inert);
	const labelLook = pending ? FADE_OUT : (muted || inert) && look.label;
	const press = () => {
		if (inert || pending) return;
		if (waits !== undefined) acting.press(true);
		else if (muted) {
			if (host) host();
			else keep();
		} else if (given === undefined) acting.press(true);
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
			aria-description={muted ? reasoned : undefined}
			inert={painted || undefined}
			onClick={(event) => {
				onClick?.(event);
				endSubmit(submits, event);
				press();
			}}
			className={cn(button({ act: kind, fit }), BOX, faceLook)}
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
			{count !== undefined ? (
				<span className={cn(GLYPH, pending && FADE_OUT, painted && HIDDEN)}>
					<CountBase value={count} inAct />
				</span>
			) : null}
			{pending ? (
				<span className={cn(SPINNER_LAYER, look.pending, FADE_IN)}>
					<Spinner />
				</span>
			) : null}
		</BaseButton>
	);
	if (host || (!muted && !line)) return face;
	const reason = muted ? (
		<Reason shown={said}>{reasoned}</Reason>
	) : (
		<Reason
			shown={acting.line !== undefined}
			failed={acting.holds || acting.pending === undefined}
			recover={acting.recover}
		>
			{acting.line ?? ""}
		</Reason>
	);
	return (
		<div className={STACK}>
			{face}
			{reason}
		</div>
	);
}
