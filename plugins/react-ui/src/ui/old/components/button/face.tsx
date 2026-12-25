import type {
	IconLinkAct,
	IconName,
	LinkAct,
} from "@slotform/ui-core/descriptors";
import type { ButtonAct, ButtonFit } from "@slotform/ui-core/roster/button";
import { type Act, type IconAct, wiringOf } from "../../../lib/act.ts";
import { IconButtonLink } from "../../atoms/button/glyph.tsx";
import { ButtonLink, routeOf } from "../../atoms/button/link.tsx";
import { ButtonBase } from "./base.tsx";
import { AttemptGlyph } from "./index.tsx";

/** A labelled act as its host draws it, `useOffer`'s `given`: a Button that runs an `Act`, or the anchor that goes to a `LinkAct`'s route, in the same look; none while its read waits, the box painted at its kind and fit. */
export function ActFace(props: {
	act: Act | LinkAct | undefined;
	kind: ButtonAct;
	fit?: ButtonFit;
	icon?: IconName;
}) {
	const { act, kind, fit, icon } = props;
	if (act === undefined)
		return <ButtonBase act={kind} fit={fit} icon={icon} label="" painted />;
	const href = routeOf(act);
	if (href !== undefined)
		return (
			<ButtonLink
				act={kind}
				fit={fit}
				icon={icon}
				label={act.label}
				href={href}
			/>
		);
	const own = "href" in act ? undefined : act;
	return (
		<ButtonBase
			act={kind === "secondary" && own?.destructive ? "destructive" : kind}
			fit={fit}
			icon={icon}
			label={act.label}
			onAct={own?.onAct}
			{...(own ? wiringOf(own) : {})}
			blocked={act.blocked}
		/>
	);
}

/** An icon act as its host draws it: the glyph that runs an `IconAct`, or the one that goes to an `IconLinkAct`'s route; a blocked link is inert, as a blocked act is, and gives its reason. Outside the package's exports. */
export function IconActFace(props: {
	act: IconAct | IconLinkAct;
	tabIndex?: -1;
}) {
	const { act, tabIndex } = props;
	const href = routeOf(act);
	if (href !== undefined)
		return (
			<IconButtonLink
				icon={act.icon}
				label={act.label}
				href={href}
				tabIndex={tabIndex}
			/>
		);
	const own = "href" in act ? undefined : act;
	return (
		<AttemptGlyph
			tabIndex={tabIndex}
			icon={act.icon}
			label={act.label}
			act={own?.destructive ? "destructive" : undefined}
			blocked={act.blocked}
			onAct={own?.onAct}
			{...(own ? wiringOf(own) : {})}
		/>
	);
}
