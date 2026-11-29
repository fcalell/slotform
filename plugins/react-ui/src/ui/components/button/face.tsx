import type {
	IconLinkAct,
	IconName,
	LinkAct,
} from "@slotform/ui-core/descriptors";
import type { ButtonAct, ButtonFit } from "@slotform/ui-core/roster/button";
import { IconButtonLink } from "../../atoms/button/glyph.tsx";
import { ButtonLink } from "../../atoms/button/link.tsx";
import { type Act, type IconAct, wiringOf } from "../../lib/act.ts";
import { ButtonBase } from "./base.tsx";
import { AttemptGlyph } from "./index.tsx";

/** A labelled act as its host draws it: a Button that runs an `Act`, or the anchor that goes to a `LinkAct`'s route, in the same look. */
export function ActFace(props: {
	act: Act | LinkAct;
	kind: ButtonAct;
	fit?: ButtonFit;
	icon?: IconName;
	blocked?: string;
	tabIndex?: -1;
}) {
	const { act, kind, fit, icon, blocked, tabIndex } = props;
	const own = "href" in act ? undefined : act;
	if ("href" in act && act.blocked === undefined)
		return (
			<ButtonLink
				act={kind}
				fit={fit}
				icon={icon}
				label={act.label}
				href={act.href}
				tabIndex={tabIndex}
			/>
		);
	return (
		<ButtonBase
			act={
				kind === "secondary" && "destructive" in act && act.destructive
					? "destructive"
					: kind
			}
			fit={fit}
			icon={icon}
			label={act.label}
			onAct={own?.onAct}
			{...(own ? wiringOf(own) : {})}
			blocked={own ? (blocked ?? own.blocked) : act.blocked}
			tabIndex={tabIndex}
		/>
	);
}

/** An icon act as its host draws it: the glyph that runs an `IconAct`, or the one that goes to an `IconLinkAct`'s route; a blocked link is inert, as a blocked act is, and gives its reason. Outside the package's exports. */
export function IconActFace(props: {
	act: IconAct | IconLinkAct;
	tabIndex?: -1;
}) {
	const { act, tabIndex } = props;
	if ("href" in act && act.blocked === undefined) {
		return (
			<IconButtonLink
				icon={act.icon}
				label={act.label}
				href={act.href}
				tabIndex={tabIndex}
			/>
		);
	}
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
