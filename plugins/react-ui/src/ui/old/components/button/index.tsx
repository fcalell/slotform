import { cn } from "@slotform/ui-core/cn";
import type { ActText, IconName, Sent } from "@slotform/ui-core/descriptors";
import { useOffer } from "@slotform/ui-core/react/acts";
import { ReasonHostContext, usePressed } from "@slotform/ui-core/react/reason";
import type { Datum, Query } from "@slotform/ui-core/read";
import {
	type ButtonAct,
	type ButtonFit,
	link,
} from "@slotform/ui-core/roster/button";
import { type ReactElement, use } from "react";
import { useOneAct } from "../../../lib/act.ts";
import type { Closed } from "../../../lib/closed.ts";
import { ActInert } from "../../../lib/form.ts";
import { toast } from "../../../lib/toast.ts";
import {
	IconButtonBase,
	IconButtonLink,
	PaintedAct,
} from "../../atoms/button/glyph.tsx";
import { ButtonLink, TEXT_PRESS } from "../../atoms/button/link.tsx";
import { InlineAction } from "../../atoms/button/look.ts";
import { CountBase } from "../../atoms/count/base.tsx";
import { ButtonBase } from "./base.tsx";

interface Named extends Closed {
	/** The act's accessible name and, in the labelled forms, its visible text (a short phrase; truncates). */
	label: string;
}

type ButtonPressing =
	| { onAct?: () => unknown; send?: undefined; sheet?: undefined }
	| { send: Sent; onAct?: undefined; sheet?: undefined }
	| { sheet: ReactElement; onAct?: undefined; send?: undefined }
	| {
			send: Sent;
			sheet: (sent: Query<never>) => ReactElement;
			onAct?: undefined;
	  };

type Wired = Named &
	Pick<ActText, "confirm" | "done" | "to" | "close" | "urgent" | "subject"> &
	ButtonPressing;

/** A labelled act that runs. */
export type ButtonAttemptProps = Wired & {
	/** The act's kind: the accent fill (`primary`, the default), the danger fill, a hairline, the hairline in danger ink, or quiet words in the meta ink. */
	act?: ButtonAct;
	/** What it sits in: a body (the default), full width under a field. */
	fit?: ButtonFit;
	/** A glyph before the label, in the label's ink. */
	icon?: IconName;
	/** A number after the label, in the label's ink. */
	count?: number;
	/** Why the act cannot run (a sentence; wraps): it is inert, and shows this under itself once pressed or once its form or sheet is touched. A selection (an ability's answer) paints the act while its read waits and blocks it with the failed sentence once it ended. */
	blocked?: Datum<string | undefined>;
	href?: undefined;
	glyph?: undefined;
};

/** The icon form that runs: a square act with no boundary at rest. */
export type ButtonGlyphProps = Wired & {
	/** `quiet` (the default) draws the glyph in the meta ink, `destructive` in the danger ink, `primary` on the accent fill. */
	act?: "quiet" | "destructive" | "primary";
	/** What it sits in: a body (the default), or a field's end. */
	fit?: ButtonFit;
	/** The glyph. */
	icon: IconName;
	/** Draws the glyph alone, the label its tooltip and accessible name. */
	glyph: true;
	/** Why the act cannot run (a sentence): it takes focus and says so to a screen reader, and a press or a touch shows it, in its holder's line or a toast. A selection paints the glyph while its read waits and stands it as the alert glyph, blocked and named by the failed sentence, once it ended. */
	blocked?: Datum<string | undefined>;
	href?: undefined;
};

/** The link form: an anchor to a route or an external URL, which runs nothing, so it never pends. */
export interface ButtonRouteProps extends Named {
	/** Without an `act` the anchor is accent ink in the type of the line it sits in; with one, it takes that act's look. */
	act?: ButtonAct;
	/** The target size outside text. */
	fit?: ButtonFit;
	/** A glyph before the label, in an act's look. */
	icon?: IconName;
	/** Where it goes: a route of the app or an external URL. */
	href: string;
	/** Why it cannot be followed (a sentence; wraps): it draws as a blocked act with no destination that a press, a key, a touch or a context menu could follow, and gives this reason once pressed. A selection paints it while its read waits. */
	blocked?: Datum<string | undefined>;
	glyph?: undefined;
}

/** The link form drawn as an icon. */
export interface ButtonRouteGlyphProps extends Named {
	/** What it sits in: a body (the default), or a field's end. */
	fit?: ButtonFit;
	/** The glyph. */
	icon: IconName;
	/** Draws the glyph alone, the label its tooltip and accessible name. */
	glyph: true;
	/** Where it goes: a route of the app or an external URL. */
	href: string;
	/** Why it cannot be followed, as the labelled link form's. */
	blocked?: Datum<string | undefined>;
}

export type ButtonProps =
	| ButtonAttemptProps
	| ButtonGlyphProps
	| ButtonRouteProps
	| ButtonRouteGlyphProps;

interface Shown {
	label: string;
	blocked?: string;
}

/** An act: a labelled one that runs (it holds its own attempt, and draws a rejection in a line under itself), the same with an `href` as a link, or with `glyph` as an icon alone. Pending and blocked acts keep focus and ignore the press. */
export function Button(props: ButtonProps) {
	const inline = use(InlineAction);
	if (props.href !== undefined) return <Route {...props} inline={inline} />;
	if (inline) return <AttemptInline {...props} />;
	if (props.glyph) return <AttemptIcon {...props} />;
	return <AttemptLabelled {...props} />;
}

function Route(
	props: (ButtonRouteProps | ButtonRouteGlyphProps) & { inline: boolean },
) {
	const { given } = useOffer<Shown>({
		label: props.label,
		blocked: props.blocked,
	});
	if (!given)
		return props.glyph ? (
			<PaintedAct fit={props.fit} />
		) : (
			<ButtonBase act={props.act} fit={props.fit} label="" painted />
		);
	const { label, blocked } = given;
	if (blocked !== undefined) {
		if (props.inline) return <AttemptInline label={label} blocked={blocked} />;
		if (props.glyph)
			return (
				<AttemptGlyph
					icon={props.icon}
					fit={props.fit}
					label={label}
					blocked={blocked}
				/>
			);
		return (
			<ButtonBase
				act={props.act ?? "secondary"}
				fit={props.fit}
				icon={props.icon}
				label={label}
				blocked={blocked}
				line
			/>
		);
	}
	if (props.inline)
		return <ButtonLink fit="inline" href={props.href} label={label} />;
	if (props.glyph)
		return (
			<IconButtonLink
				icon={props.icon}
				fit={props.fit}
				label={label}
				href={props.href}
			/>
		);
	return (
		<ButtonLink
			act={props.act}
			fit={props.fit}
			icon={props.icon}
			label={label}
			href={props.href}
		/>
	);
}

function AttemptLabelled(props: ButtonAttemptProps) {
	const { given } = useOffer<Shown>({
		label: props.label,
		blocked: props.blocked,
	});
	return (
		<ButtonBase
			act={props.act}
			fit={props.fit}
			icon={props.icon}
			label={given?.label ?? props.label}
			count={props.count}
			onAct={props.onAct}
			send={props.send}
			confirm={props.confirm}
			done={props.done}
			to={props.to}
			close={props.close}
			urgent={props.urgent}
			subject={props.subject}
			sheet={props.sheet}
			blocked={given?.blocked}
			painted={!given}
			line
		/>
	);
}

function AttemptIcon(props: ButtonGlyphProps) {
	const { given } = useOffer<Shown & { icon: IconName }>({
		label: props.label,
		icon: props.icon,
		blocked: props.blocked,
	});
	if (!given) return <PaintedAct fit={props.fit} />;
	return (
		<AttemptGlyph
			{...props}
			icon={given.icon}
			label={given.label}
			blocked={given.blocked}
		/>
	);
}

const INLINE_INERT =
	"aria-disabled:text-ink-meta aria-disabled:decoration-transparent";

function AttemptInline(props: ButtonAttemptProps | ButtonGlyphProps) {
	const { onAct, send, confirm, done, to, close, sheet, urgent, subject } =
		props;
	const { given } = useOffer<Shown>({
		label: props.label,
		blocked: props.blocked,
	});
	const label = given?.label ?? props.label;
	const acting = useOneAct(
		"line",
		given && {
			onAct,
			send,
			label,
			confirm,
			done,
			to,
			close,
			sheet,
			urgent,
			subject,
			blocked: given.blocked,
			destructive: props.act === "destructive" || props.act === "danger",
		},
	);
	const [pressed, press] = usePressed(given?.blocked);
	const reason = pressed ? given?.blocked : acting.line;
	const recover = pressed ? undefined : acting.recover;
	const pending = acting.pending !== undefined;
	const inert = !given || given.blocked !== undefined || pending;
	const run = () => {
		if (!given || pending) return;
		if (given.blocked !== undefined) return press();
		acting.press(true);
	};
	return (
		<>
			<button
				type="button"
				aria-busy={pending || undefined}
				aria-disabled={inert || undefined}
				aria-description={given?.blocked}
				onClick={run}
				className={cn(link({ fit: "inline" }), TEXT_PRESS.inline, INLINE_INERT)}
			>
				{label}
				{"count" in props && props.count !== undefined ? (
					<>
						{" "}
						<CountBase value={props.count} inAct />
					</>
				) : null}
			</button>
			{reason ? (
				<span role="alert">
					{" "}
					{reason}
					{recover ? (
						<>
							{" "}
							<button
								type="button"
								onClick={recover.run}
								className={cn(link({ fit: "inline" }), TEXT_PRESS.inline)}
							>
								{recover.label}
							</button>
						</>
					) : null}
				</span>
			) : null}
		</>
	);
}

/** The icon form that runs, holding its own attempt (a rejection raises a failed toast), or, given `pending`, its host's: then a press calls `onAct`, which attempts it under the host's key, and the glyph stays inert while the host holds another. A host whose rows stand in one Tab stop (a grid) hands it `tabIndex={-1}`. Outside the package's exports. */
export function AttemptGlyph({
	act,
	fit,
	icon,
	label,
	blocked,
	onAct,
	tabIndex,
	pending: given,
	...wiring
}: Omit<ButtonGlyphProps, "glyph" | "blocked"> & {
	blocked?: string;
	tabIndex?: -1;
	pending?: boolean;
}) {
	const destructive = act === "destructive";
	const acting = useOneAct("toast", {
		onAct,
		label,
		destructive,
		blocked,
		...wiring,
	});
	const host = use(ReasonHostContext);
	const inert = use(ActInert) && given !== true;
	const waits = acting.pending === undefined ? undefined : acting.line;
	const press = () => {
		if (blocked !== undefined) {
			if (host) host();
			else toast(blocked, { tone: "failed", subject: label });
		} else if (given === undefined) acting.press(true);
		else onAct?.();
	};
	return (
		<IconButtonBase
			icon={icon}
			fit={fit}
			label={label}
			destructive={destructive}
			primary={act === "primary"}
			disabled={inert}
			blocked={(blocked ?? waits) !== undefined || undefined}
			aria-description={blocked ?? waits}
			pending={given ?? (acting.pending !== undefined && waits === undefined)}
			tabIndex={tabIndex}
			onClick={press}
		/>
	);
}
