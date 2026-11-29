import type { IconLinkAct, LinkAct } from "@slotform/ui-core/descriptors";
import type { ButtonAct, ButtonFit } from "@slotform/ui-core/roster/button";
import { IconButtonLink } from "../../atoms/button/glyph.tsx";
import { ButtonLink, routeOf } from "../../atoms/button/link.tsx";
import { type Act, type IconAct, wiringOf } from "../../lib/act.ts";
import { ButtonBase } from "./base.tsx";
import { AttemptGlyph } from "./index.tsx";

/** A labelled act as its host draws it: a Button that runs an `Act`, or the anchor that goes to a `LinkAct`'s route, in the same look. */
export function ActFace(props: {
	act: Act | LinkAct;
	kind: ButtonAct;
	fit?: ButtonFit;
	blocked?: string;
}) {
	const { act, kind, fit, blocked } = props;
	const href = routeOf(act);
	if (href !== undefined)
		return <ButtonLink act={kind} fit={fit} label={act.label} href={href} />;
	const own = "href" in act ? undefined : act;
	return (
		<ButtonBase
			act={kind === "secondary" && own?.destructive ? "destructive" : kind}
			fit={fit}
			label={act.label}
			onAct={own?.onAct}
			{...(own ? wiringOf(own) : {})}
			blocked={own ? (blocked ?? own.blocked) : act.blocked}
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
