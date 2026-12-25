import { Button as BaseButton } from "@base-ui/react/button";
import {
	chosenAbsent,
	kindOf,
	NO_FAILURE,
	reportSentence,
} from "@slotform/ui-core/action-bar";
import { identified } from "@slotform/ui-core/acts";
import { cn } from "@slotform/ui-core/cn";
import type { ChosenCount } from "@slotform/ui-core/descriptors";
import { formatterFor } from "@slotform/ui-core/format";
import {
	type Acting,
	type Attemptable,
	useActs,
	useOffers,
} from "@slotform/ui-core/react/acts";
import { ReasonHostContext } from "@slotform/ui-core/react/reason";
import { useTouched } from "@slotform/ui-core/react/touched";
import { useWords } from "@slotform/ui-core/react/words";
import { readKey } from "@slotform/ui-core/read";
import { pressStands } from "@slotform/ui-core/reason";
import {
	ACTION_BAR,
	ACTION_BAR_ACTS,
	ACTION_BAR_ALL,
	ACTION_BAR_CHOSEN,
	ACTION_BAR_CHOSEN_COLUMN,
} from "@slotform/ui-core/roster/action-bar";
import { PRESS_WASH, text } from "@slotform/ui-core/roster/shared";
import { filled, type Words } from "@slotform/ui-core/tokens";
import { useState } from "react";
import { type BarAct, type IconAct, useAct } from "../../../lib/act.ts";
import { ActInert, SubmitContext } from "../../../lib/form.ts";
import { IconButtonBase } from "../../atoms/button/glyph.tsx";
import { ButtonLink, routeOf } from "../../atoms/button/link.tsx";
import { Reason } from "../../atoms/button/reason.tsx";
import { PendingBar } from "../banner/pending.tsx";
import { ButtonBase } from "../button/base.tsx";
import { ActFace } from "../button/face.tsx";
import { MenuBase } from "../menu/base.tsx";
import type { ActionBarProps } from "./index.tsx";

const BAR = "@container/acts flex flex-col w-full";
const ACTS =
	"flex flex-wrap items-center justify-end min-w-0 acts-stacked:flex-col acts-stacked:items-stretch acts-stacked:*:w-full";
const LINE = "text-end acts-stacked:text-start";

const HOLD = "relative self-stretch";
const OVER = "absolute inset-0";
const GHOST = "invisible";

const SELECTION = "flex flex-wrap items-center justify-between self-stretch";
const CHOSEN_ACTS = "flex items-center";
const COUNT = "flex items-center shrink-0";
const ALL = cn(
	"inline-flex shrink-0 items-center whitespace-nowrap text-ink-meta",
	PRESS_WASH,
);
const ALL_LABEL = "whitespace-nowrap";
const SENTENCE = "shrink-0 whitespace-nowrap tabular-nums";
const NUMBER = formatterFor("number");

interface Standing {
	key: string;
	act: BarAct | IconAct | undefined;
	painted: boolean;
	blocked: string | undefined;
}

interface ActionBarInternal {
	kept?: boolean;
	acting?: Acting<string>;
	painted?: boolean;
	ended?: string;
	submits?: boolean;
	note?: string;
}

function boundTo<A extends BarAct | IconAct>(
	act: A | undefined,
	members: unknown,
): A | undefined {
	if (act === undefined || "href" in act) return act;
	return { ...act, subject: [members, act.subject] };
}

function reporting(
	chosen: ChosenCount | undefined,
	words: Words,
): Attemptable["report"] {
	const report = chosen?.report;
	return (
		report &&
		((result) => {
			const said = report(result);
			return said && reportSentence(words, said);
		})
	);
}

const isPrimary = (act: BarAct | IconAct | undefined) =>
	act !== undefined && !("href" in act) && act.primary === true;

function AllAct(props: { label: string; onAct: () => void; pending: boolean }) {
	return (
		<BaseButton
			disabled={props.pending}
			focusableWhenDisabled
			onClick={props.onAct}
			className={cn(ACTION_BAR_ALL, ALL)}
		>
			<span className={cn(text({ role: "meta" }), ALL_LABEL)}>
				{props.label}
			</span>
		</BaseButton>
	);
}

function Count({ chosen, pending }: { chosen: ChosenCount; pending: boolean }) {
	const words = useWords();
	const { onAll } = chosen;
	const counts = {
		count: NUMBER.format(chosen.count),
		of: NUMBER.format(chosen.of ?? chosen.count),
		noun: chosen.noun ?? "",
	};
	const said =
		chosen.of === undefined
			? filled(
					chosen.noun === undefined ? words.chosen : words.chosenNoun,
					counts,
				)
			: chosen.noun === undefined
				? filled(words.chosenOf, counts)
				: filled(words.chosenNounOf, counts);
	return (
		<div className={cn(ACTION_BAR_CHOSEN, COUNT)}>
			<span role="status" className={cn(text({ role: "meta" }), SENTENCE)}>
				{said}
			</span>
			{onAll && (chosen.of === undefined || chosen.count < chosen.of) ? (
				<AllAct
					pending={pending}
					label={words.chooseAll}
					onAct={() => onAll(true)}
				/>
			) : null}
			{onAll && chosen.count > 0 ? (
				<IconButtonBase
					disabled={pending}
					icon="X"
					label={words.chooseNone}
					onClick={() => onAll(false)}
				/>
			) : null}
		</div>
	);
}

export function ActionBarBase({
	acts: offered,
	chosen,
	pending,
	kept,
	acting: given,
	painted = false,
	ended,
	submits = false,
	note,
}: ActionBarProps & ActionBarInternal) {
	const words = useWords();
	const own = useAct<string>("line");
	const acting = given ?? own;
	const report = reporting(chosen, words);
	const offers = useOffers<BarAct>(offered);
	const acts = offers.map((offer, at): Standing => {
		const from = offered[at];
		const principal = isPrimary(offer.given);
		return {
			key:
				(offer.given as Partial<BarAct> | undefined)?.key ??
				`waiting:${readKey(from) ?? at}`,
			act: chosen ? boundTo(offer.given, chosen.members) : offer.given,
			painted: offer.waits || (principal && painted),
			blocked: principal && ended !== undefined ? ended : offer.blocked,
		};
	});
	const { touched, leave } = useTouched();
	const standingActs = identified(
		"ActionBar",
		offers.flatMap(({ given: act }) => (act ? [act] : [])),
	);
	useActs(
		acting,
		new Map(
			acts.flatMap(
				({ key, act, blocked, painted: waits }): [string, Attemptable][] => {
					if (!act || "href" in act || !standingActs.has(key)) return [];
					const own = (act as Attemptable).within;
					const leaves = act.primary || act.to !== undefined;
					return [
						[
							key,
							{
								...act,
								blocked: waits ? "" : blocked,
								report,
								within: leaves
									? (command) =>
											leave.run(() => (own ? own(command) : command()))
									: own,
							},
						],
					];
				},
			),
		),
	);
	const [pressedUnder, setPressedUnder] = useState<string>();
	const pressed = pressStands(ended, pressedUnder);
	const reasoned =
		ended === undefined ? acts : acts.filter((one) => !isPrimary(one.act));
	const reason = reasoned.findLast((one) => one.blocked !== undefined)?.blocked;
	const pressedReason = reasoned.some((one) =>
		pressStands(one.blocked, pressedUnder),
	)
		? pressedUnder
		: undefined;
	const standing = pressedReason ?? (touched ? reason : undefined);
	const said = acting.line ?? note ?? standing ?? (pressed ? ended : undefined);
	const failed =
		acting.line !== undefined && acting.pending === undefined && !pressed;
	const button = (
		{ key, act, painted: paints, blocked }: Standing,
		ghost: boolean,
	) => {
		const principal = isPrimary(act);
		const running = acting.pending === key;
		if (act === undefined)
			return <ActFace key={key} act={act} kind="secondary" />;
		const href = acting.holds ? undefined : routeOf(act);
		if (href !== undefined)
			return (
				<ButtonLink
					key={key}
					act="quiet"
					icon={act.icon}
					label={act.label}
					href={href}
				/>
			);
		return (
			<ReasonHostContext key={key} value={() => setPressedUnder(blocked)}>
				<SubmitContext value={!ghost && principal && submits}>
					<ActInert value={ghost || (acting.holds && !running)}>
						<ButtonBase
							act={kindOf("href" in act ? {} : act)}
							label={act.label}
							onAct={"href" in act ? undefined : () => acting.press(key)}
							pending={running}
							blocked={blocked}
							painted={paints}
						/>
					</ActInert>
				</SubmitContext>
			</ReasonHostContext>
		);
	};
	const acted = (ghost: boolean) => (
		<div className={cn(ACTION_BAR_ACTS, ACTS)}>
			{acts.map((one) => button(one, ghost))}
		</div>
	);
	const lone = acts.length === 1 ? acts[0] : undefined;
	const principal = acts.find((one) => isPrimary(one.act)) ?? lone;
	const folded = acts.filter((one) => one !== principal);
	const items = folded.flatMap((one) =>
		one.act ? [{ ...one.act, key: one.key, blocked: one.blocked }] : [],
	);
	const chose = (ghost: boolean) => (
		<div className={cn(ACTION_BAR_ACTS, CHOSEN_ACTS)}>
			{folded.length > 0 ? (
				<MenuBase
					acting={acting}
					label={words.more}
					title={words.more}
					items={items}
					painted={items.length === 0}
				/>
			) : null}
			{principal ? button(principal, ghost) : null}
		</div>
	);
	const bar = (ghost: boolean) => (
		<div className={cn(ACTION_BAR, BAR, chosen && ACTION_BAR_CHOSEN_COLUMN)}>
			{chosen ? (
				<div className={cn(ACTION_BAR_CHOSEN, SELECTION)}>
					<Count chosen={chosen} pending={acting.holds} />
					{chose(ghost)}
				</div>
			) : (
				acted(ghost)
			)}
			{said === undefined && !kept ? null : (
				<div className={LINE}>
					<Reason
						kept={kept}
						failed={failed}
						shown={said !== undefined}
						recover={acting.line === said ? acting.recover : undefined}
					>
						{said ?? NO_FAILURE}
					</Reason>
				</div>
			)}
		</div>
	);
	if (chosen && chosenAbsent(chosen)) return null;
	if (pending === undefined) return bar(false);
	return (
		<div className={HOLD}>
			<div inert aria-hidden className={GHOST}>
				{bar(true)}
			</div>
			<div className={OVER}>
				<PendingBar {...pending} />
			</div>
		</div>
	);
}
