import { cn } from "@slotform/ui-core/cn";
import type { LinkAct, Run, Runs } from "@slotform/ui-core/descriptors";
import type { ProcedureCall } from "@slotform/ui-core/form";
import {
	GATE,
	GATE_COLUMN,
	GATE_LOCKUP_ROW,
	GATE_STEP,
} from "@slotform/ui-core/roster/gate";
import {
	BLOCK_IN,
	CARD_ROWS,
	SCROLL_Y,
	text,
} from "@slotform/ui-core/roster/shared";
import { runsOf } from "@slotform/ui-core/runs";
import { Children, type ReactNode, use, useId, useState } from "react";
import type { Act } from "../../lib/act.ts";
import type { Closed } from "../../lib/closed.ts";
import { RunText } from "../../lib/code.tsx";
import { PageTitle } from "../../lib/container.ts";
import { focusFirst } from "../../lib/focus.ts";
import { HeadingContext } from "../../lib/heading.ts";
import { Lockup, useLockup } from "../../lib/lockup.tsx";
import { DistanceContext } from "../../lib/media.ts";
import { useScrolls } from "../../lib/scrolls.ts";
import { GATE_CENTRED } from "../../lib/walk-classes.ts";
import { Scroller, useScroller } from "../../lib/window.tsx";
import { ActionBarBase } from "../action-bar/base.tsx";
import { FormRows, FormShell } from "../form/base.tsx";
import { useStandingForm } from "../form/derive.tsx";
import type { FormProps } from "../form/index.tsx";
import { ContainerHost, ContainerMain } from "../shell/host.tsx";
import { StepCount } from "../step-count/index.tsx";

const BOX = "flex flex-col grow min-w-0 h-dvh overflow-hidden";
const PAGE = `flex flex-col items-center grow min-h-0 ${SCROLL_Y}`;
const COLUMN = GATE_CENTRED;
const COLUMN_TOUCH = "touch:my-0";
const STACK = "flex flex-col";

/** A page outside the shell: what the product is, where the flow stands, what this step is. */
export interface GateProps<P extends ProcedureCall = ProcedureCall>
	extends Closed {
	/** A `Banner` standing in the step under the title and description, before the body, at the column's width: a verdict stands with the content it is about. */
	banner?: ReactNode;
	/** The page's one `h1` (a short phrase; wraps). */
	title: string;
	/** A meta line under the title, a sentence or runs: `{ strong }` runs draw at weight 500 (the address the step names) (a sentence; wraps). */
	description?: Run | Runs;
	/** Where an onboarding flow stands, a `StepCount` between the mark and the title. */
	step?: {
		/** The step this page is, counting from 1. */
		at: number;
		/** How many steps the flow has. */
		of: number;
	};
	/** The step's body, ahead of the `form`: a `PickerList`, `Section`s of rows, a first run's `Button`s, or the step's controls drawn directly when it holds only local state. */
	children?: ReactNode;
	/** The step's acts in reading order, the filled act last (a first run's "Connect", a consent's Decline then Allow, a Back then a Continue, a way home as a `LinkAct`), drawn as an `ActionBar` under the body, as a form's bar stands: across the column, the filled act on top, a blocked act's reason under them. */
	acts?: (Act | LinkAct)[];
	/** The step's form, a `Form`'s props (its procedure, its fields), drawn after the body in the column: its fields a card, its bar after the card. */
	form?: FormProps<P>;
}

const opens = (step: HTMLDivElement | null) => {
	if (step) focusFirst(step, "input, textarea");
};

function GateStep(props: { fresh: boolean; children: ReactNode }) {
	return (
		<div ref={opens} className={cn(GATE_STEP, STACK, props.fresh && BLOCK_IN)}>
			{props.children}
		</div>
	);
}

function GateForm<P extends ProcedureCall>(props: { form: FormProps<P> }) {
	const { form, frame, touch, bar, guards } = useStandingForm(props.form);
	const fieldless =
		form.groups === undefined &&
		Children.count(form.children) === 0 &&
		form.after === undefined &&
		form.read === undefined;
	return (
		<FormShell
			frame={frame}
			touch={touch}
			guards={guards}
			edited={form.edited}
			className={cn(GATE_STEP, STACK)}
		>
			{fieldless ? null : (
				<div className={CARD_ROWS}>
					<FormRows
						frame={frame}
						groups={form.groups}
						empty={form.empty}
						after={form.after}
					>
						{form.children}
					</FormRows>
				</div>
			)}
			{bar}
		</FormShell>
	);
}

/** A root container for a page outside the shell (sign-in, a consent step): one centred column at the `auth` width on the surface. */
export function Gate<P extends ProcedureCall = ProcedureCall>({
	title,
	description,
	step,
	banner,
	acts,
	form,
	children,
}: GateProps<P>) {
	const lockup = useLockup();
	const far = use(DistanceContext);
	const titleId = useId();
	const [opened] = useState(title);
	const scroll = useScroller();
	useScrolls(scroll.node);
	return (
		<ContainerHost>
			<PageTitle value={titleId}>
				<HeadingContext value={2}>
					<div className={BOX}>
						<ContainerMain>
							<div ref={scroll.ref} className={cn(GATE, PAGE)}>
								<Scroller value={scroll}>
									<div
										className={cn(GATE_COLUMN, COLUMN, !far && COLUMN_TOUCH)}
									>
										<GateStep key={title} fresh={title !== opened}>
											{lockup ? (
												<Lockup lockup={lockup} className={GATE_LOCKUP_ROW} />
											) : null}
											{step ? <StepCount at={step.at} of={step.of} /> : null}
											<h1 id={titleId} className={text({ role: "title" })}>
												{title}
											</h1>
											{description ? (
												<p className={text({ role: "meta" })}>
													<RunText runs={runsOf(description)} />
												</p>
											) : null}
											{banner}
											{children}
											{form ? <GateForm form={form} /> : null}
											{acts ? <ActionBarBase acts={acts} /> : null}
										</GateStep>
									</div>
								</Scroller>
							</div>
						</ContainerMain>
					</div>
				</HeadingContext>
			</PageTitle>
		</ContainerHost>
	);
}
