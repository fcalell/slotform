import { Gate } from "@slotform/react-ui/components/gate";
import { Input } from "@slotform/react-ui/components/input";
import { Pane } from "@slotform/react-ui/components/pane";
import { type Row, Section } from "@slotform/react-ui/components/section";
import { Panes } from "@slotform/react-ui/components/shell";
import { createLeave } from "@slotform/ui-core/leave";
import { rowOneLine } from "@slotform/ui-core/overflow";
import { setLoading } from "@slotform/ui-core/paint";
import { TouchedContext } from "@slotform/ui-core/react/touched";
import { type ReactNode, useEffect, useLayoutEffect, useState } from "react";
import { ago } from "../ago.ts";
import type { ShowcaseScene } from "../class-sets.ts";
import {
	endedAt,
	type HeldState,
	isHeld,
	itemsAt,
	type Reads,
	readsAt,
} from "../waiting.ts";
import { Judged } from "./judged.tsx";
import { STAND_INS, StandInCard, Wide } from "./layout-context.tsx";
import { Paged } from "./more.tsx";
import { press, Stage } from "./overlay-stage.tsx";
import { isPaint } from "./painted.tsx";
import { Pressed } from "./pending.tsx";
import { Column } from "./place.tsx";
import {
	act,
	BADGES,
	CHANGES,
	CHIPPED,
	DEPLOYS,
	ENTRIES,
	FACT_CHANGES,
	FACTS,
	FILES,
	HOPS,
	HOST_KEYS,
	HOSTS,
	IMPORTS,
	INVITES,
	ITEMS,
	issues,
	LEGS,
	LINES,
	MARKS,
	NOTES,
	ONE_LINE,
	openFiles,
	REVIEW,
	rowOf,
	SERVER,
	SETTINGS,
	SHAPES,
	SOURCES,
	STAGES,
	STEPS,
	TICKS,
	WORKSPACES,
} from "./section-rows.ts";

const INVITE = { icon: "UserPlus" as const, label: "Invite", onAct: act };
// A touched form, so a blocked act shows its reason.
const TOUCHED = { touched: true, touch: act, leave: createLeave() };
const DESCRIPTION = "People who can open this workspace.";
const MENU = [
	{ label: "Export members", onAct: act },
	{ label: "Remove all", onAct: act, destructive: true },
];
const HEADING = "TEXT.role.heading";

// The head's `more` trigger opens from the pointer (a popover's on its press
// down, a sheet's on its click).
function openMore(stage: HTMLElement) {
	const trigger = stage.querySelector<HTMLElement>("button");
	if (trigger?.getAttribute("aria-haspopup") === "menu") {
		trigger.dispatchEvent(
			new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }),
		);
		trigger.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
	}
	press(trigger);
}

// The scene at touch is the page its rows decide their structure by, the desktop none: docs/architecture/ui-core/layout.md, "Touch rows".
function Page(props: { children: ReactNode }) {
	return (
		<div className="flex flex-col gap-section w-sheet max-w-full touch:@container/page">
			{props.children}
		</div>
	);
}

// The rows of a read's names, for a section over `Reads`: each a person, so
// the waiting rows paint the avatar the loaded ones lead with.
const named = (names: readonly string[]): Row[] =>
	names.map((name) => ({
		key: name,
		leading: { avatar: { name } },
		title: name,
	}));

// ── The Section over parts (`children`) ─────────────────────────────────

// A Section over a read still to answer: its description, act and more paint,
// inert, with a body's leaves where they stand; the count is not drawn. The
// first holds the read as its root (it is busy), the second a selection of it.
function Waiting({ reads }: { reads: Reads }) {
	const { waiting } = reads;
	return (
		<Wide>
			<Section
				title="Members"
				description={waiting.at(() => DESCRIPTION)}
				act={waiting.at(() => INVITE)}
				more={waiting.at(() => MENU)}
				read={waiting}
			>
				<StandInCard />
			</Section>
			<Section
				title="Devices"
				act={{ icon: "Plus", label: "Add", onAct: act }}
				read={waiting.at((rows) => rows)}
			>
				<StandInCard />
			</Section>
			<Section
				title="People"
				description={waiting.at(() => DESCRIPTION)}
				act={waiting.at(() => INVITE)}
				items={waiting.at(named)}
			/>
		</Wide>
	);
}

// A Section over a read that holds rows: busy draws the mark after the title,
// stale and paused the line under the head; the body is the loaded tree.
function Held({ reads, state }: { reads: Reads; state: HeldState }) {
	return (
		<Wide>
			<Section title="Members" act={INVITE} read={reads[state]}>
				<StandInCard />
			</Section>
			<Section title="People" act={INVITE} items={reads[state].at(named)} />
		</Wide>
	);
}

// A read that fails stands in the body's place with its sentence and Retry,
// and one that answers not found with the missing shape; the head stays, its
// description over the ended read drawing nothing.
function Failed(props: { first: Reads; second: Reads }) {
	const { missing, failing } = props.first;
	return (
		<Wide>
			<Section
				title="Members"
				description={failing.at(() => DESCRIPTION)}
				act={INVITE}
				read={failing}
			>
				<StandInCard />
			</Section>
			<Section title="Members" read={props.second.failing}>
				<StandInCard />
			</Section>
			<Section title="Members" read={missing}>
				<StandInCard />
			</Section>
			<Section title="People" items={failing.at(named)} />
			<Section title="People" items={missing.at(named)} />
		</Wide>
	);
}

// A read that answers nothing draws the Section's own `empty`, or the generic
// sentence, in a hairline frame.
function Nothing(props: { first: Reads; second: Reads }) {
	return (
		<Wide>
			<Section
				title="Webhooks"
				read={props.first.empty}
				empty={{
					sentence: "Add an endpoint to receive an event on each deploy.",
					act: { label: "Add endpoint", onAct: act },
				}}
			/>
			<Section title="Awaiting review" read={props.second.empty} />
		</Wide>
	);
}

// A run that starts a moment after the page draws: its status mark swaps from
// waiting to running, in the row's leading and in its meta line, the old one
// leaving before the new one grows in, never the two drawn together.
function Starting() {
	const [running, setRunning] = useState(false);
	useEffect(() => setRunning(true), []);
	const tone = running ? "running" : "waiting";
	return (
		<>
			<Section
				title="Starting"
				items={[
					{
						key: "lead",
						leading: { tone },
						title: "Build the worker",
						facts: ["worker", "Ana Ruiz"],
					},
				]}
			/>
			<Section
				title="Starting, marked"
				items={[
					{
						key: "mark",
						title: "Build the worker",
						facts: [{ tone }, "worker", "Ana Ruiz"],
					},
				]}
			/>
		</>
	);
}

// A row that shows a running task: its bar is the last line of the text column,
// a badge gap under the facts, starting at the text and never under the leading
// mark (a status dot, an avatar), and a full one turns the good tone.
function Progressing() {
	return (
		<Section
			title="Progressing"
			items={[
				{
					key: "half",
					leading: { tone: "running" },
					title: "Build the worker",
					facts: ["worker", "Ana Ruiz"],
					progress: { value: 40, max: 100 },
				},
				{
					key: "full",
					title: "Build the site",
					facts: ["site", "Ana Ruiz"],
					progress: { value: 100, max: 100 },
				},
			]}
		/>
	);
}

// A fact holding a quoted name far wider than the row (a request's title given
// verbatim): the badge's text is the whole name and its box cuts it with an
// ellipsis inside the row, never past its edge. The scene judges its own edge
// and logs an error where it breaks.
const LONG_NAME = `${"Quarterly invoice export for the platform billing team ".repeat(4)}final`;
const LONG_QUOTED = `\u201C${LONG_NAME}\u201D`;

function judgeQuoted(host: HTMLElement) {
	const text = [...host.querySelectorAll("*")].find(
		(el) => el.textContent === LONG_QUOTED && el.children.length === 0,
	);
	if (!text) {
		console.error("the quoted name is not drawn as one text");
		return;
	}
	let cut: Element | null = text;
	while (cut && cut !== host) {
		if (getComputedStyle(cut).textOverflow === "ellipsis") break;
		cut = cut.parentElement;
	}
	if (!cut || cut === host)
		console.error("the quoted name's box does not cut with an ellipsis");
	else if (
		cut.getBoundingClientRect().right > host.getBoundingClientRect().right
	)
		console.error("the quoted name's box reaches past the row");
}

function LongQuoted() {
	return (
		<Judged settle={2} judge={judgeQuoted}>
			<Section
				title="Long quoted name"
				items={[
					{
						key: "long-quoted",
						title: "Export the invoices",
						facts: [{ quoted: LONG_NAME }, "Ana Ruiz"],
					},
				]}
			/>
		</Judged>
	);
}

// Rows whose line is one token wider than any sheet (a URL, an address, a word
// with no break in it): the URL and the address break at their parts, after a
// separator, an `@` or a dot, and the word anywhere, so no line reaches past
// its card. The scene judges its own edge and logs an error where it breaks.
const LONG_URL =
	"https://inspector.example/oauth/clients/registrations/2026/acme-storefront-production/client-metadata.json?version=4&format=full#redirects";
const LONG_ADDRESS =
	"deploy-notifications.storefront-production.eu-central@acme-workspace-hooks.example.com";
const LONG_WORD = "Pneumonoultramicroscopicsilicovolcanoconiosis".repeat(3);

function judgeTokens(host: HTMLElement) {
	const edge = host.getBoundingClientRect().right;
	for (const token of [LONG_URL, LONG_ADDRESS, LONG_WORD]) {
		const line = [...host.querySelectorAll("span")].find(
			(el) => el.textContent === token,
		);
		const named = `the line ${token.slice(0, 24)}…`;
		if (!line) {
			console.error(`${named} is not drawn`);
			continue;
		}
		if (line.getBoundingClientRect().right > edge + 1)
			console.error(`${named} reaches past the row`);
		for (let box: Element | null = line; box && box !== host; ) {
			if (box.scrollWidth > box.clientWidth + 1)
				console.error(`${named} overflows its ${box.tagName.toLowerCase()}`);
			box = box.parentElement;
		}
	}
}

function LongTokens() {
	return (
		<Judged settle={2} judge={judgeTokens}>
			<Section
				title="Connected apps"
				items={[
					{
						key: "url",
						leading: { icon: "Plug" },
						title: "Inspector",
						line: LONG_URL,
						facts: ["Thu, Feb 12, 11:00"],
						act: { icon: "Unplug", label: "Revoke Inspector", onAct: act },
					},
					{
						key: "address",
						leading: { icon: "Mail" },
						title: "Deploy notifications",
						line: LONG_ADDRESS,
					},
					{ key: "word", title: "One long word", line: LONG_WORD },
				]}
			/>
		</Judged>
	);
}

// A running row under a theme that scrambles its text: its leading is three
// mono glyphs, a mark and not the row's label, so the title, the facts and the
// end group's age beside a cost stand on the row's centre.
function Scrambling() {
	const [on, setOn] = useState(false);
	useLayoutEffect(() => {
		setLoading({ text: "scramble" });
		setOn(true);
		return () => setLoading({ text: "pulse" });
	}, []);
	return on ? (
		<Section
			title="Running, scrambled"
			items={[
				{
					key: "scrambled",
					leading: { tone: "running" },
					title: "Sort March receipts",
					facts: ["worker", "Ana Ruiz"],
					trailing: { age: ago(180), beside: "$0.42" },
				},
			]}
		/>
	) : null;
}

function Members() {
	return (
		<Section title="Members" description={DESCRIPTION} act={INVITE}>
			<StandInCard />
		</Section>
	);
}

// ── The Section over rows (`items`) ─────────────────────────────────────

// The sheet's shapes by state, each over a read of its own that answers, never
// answers, fails, answers not found or answers none; nothing above holds it,
// so the sheet draws its own form.
function Ended(props: { id: string; state: "empty" | "error" }) {
	return endedAt<Row>(props.id, props.state).map(({ title, items }) => (
		<Section key={title} title={title} items={items} />
	));
}

// The facts of a card whose read failed, no frame above holding it: each row
// is the failed shape itself, one that opens and one that does not, a counted
// one beside them.
function FailedFacts(props: { id: string }) {
	const failing = readsAt(props.id).failing;
	return (
		<Section
			items={[
				{
					label: "Region",
					line: "Where the workspace runs.",
					title: failing.at((rows) => rows.join(", ")),
					href: "#region",
				},
				{
					label: "Plan",
					line: "Your organisation manages it.",
					title: failing.at((rows) => rows.join(", ")),
				},
				{
					label: "Settings",
					title: failing.at((rows) => `${rows.length}`),
					href: "#settings",
				},
				// A pick whose options' read failed: its failed line stands in the
				// labelled row's value, never past the row.
				{
					label: "Owner",
					pick: {
						label: "Owner",
						value: undefined,
						placeholder: "Nobody",
						onChange: act,
						options: failing.at((rows) =>
							rows.map((row) => ({ value: row, label: row })),
						),
					},
				},
				{
					label: "Landings",
					title: failing.at((rows) => rows.join(", ")),
					act: {
						label: "Change the branch",
						icon: "GitBranch",
						onAct: act,
					},
				},
			]}
		/>
	);
}

const MORE_TITLES = {
	next: "Deploys",
	fetching: "Deploys, next page loading",
	failed: "Deploys, next page failed",
};

// The more row of a sheet over a pages read, in each state of it.
function More(props: { id: string }) {
	return (
		<Wide>
			<Paged
				id={`${props.id}/deploys`}
				rows={DEPLOYS}
				draw={(deploys, how) => (
					<Section title={MORE_TITLES[how]} items={deploys} />
				)}
			/>
			<Paged
				id={`${props.id}/workspaces`}
				rows={WORKSPACES}
				draw={(workspaces, how) => (
					<Section title={`Workspaces, ${how}`} items={workspaces} />
				)}
			/>
		</Wide>
	);
}

// Four sheets on a page as it ships, each in the scene's state: notes (a title
// over a meta line, no leading), deploys (an avatar leading, an age trailing),
// host keys (facts from data, copied) and allowed hosts (an add field over a
// sheet, the field live while the rows paint).
function Library(props: { scene: ShowcaseScene }) {
	const { scene } = props;
	const at = (name: string, rows: Row[]) =>
		itemsAt(`${scene.id}/${name}`, scene.state, rows);
	const deploys: Row[] = [
		{
			key: "d1",
			leading: { avatar: { name: "Ana Ruiz" } },
			title: "Fix invoice rounding",
			trailing: { age: "2026-01-01T00:00:00Z" },
			href: "#d1",
		},
		{
			key: "d2",
			leading: { avatar: { name: "Ben Kaya" } },
			title: "Export cohorts",
			trailing: { age: "2026-01-01T00:00:00Z" },
			href: "#d2",
		},
		{
			key: "d3",
			leading: { avatar: { name: "Ema Okafor" } },
			title: "Retry webhooks",
			trailing: { age: "2026-01-01T00:00:00Z" },
			href: "#d3",
		},
	];
	return (
		<Column>
			<Panes title="Library">
				<Pane>
					<Section
						title="Notes"
						items={at("notes", NOTES)}
						empty={{
							sentence: "Notes you write land here, newest first.",
							act: { label: "New note", onAct: act },
						}}
					/>
					<Section
						title="Deploys"
						items={at("deploys", deploys)}
						empty={{
							sentence: "Each deploy of the project lands here.",
							act: { label: "Deploy", onAct: act },
						}}
					/>
					<Section
						title="Host keys"
						items={at("keys", HOST_KEYS)}
						empty={{
							sentence: "The keys the host presents land here.",
							act: { label: "Scan host", onAct: act },
						}}
					/>
					<Section title="Server" items={at("server", SERVER)} />
					<Section
						title="Allowed hosts"
						items={at("hosts", HOSTS)}
						empty={{ sentence: "Hosts you allow land here." }}
					></Section>
					<Input
						label="Add host"
						value=""
						onChange={act}
						placeholder="docs.example.org"
						act={{ icon: "Plus", label: "Add host", onAct: act }}
					/>
				</Pane>
			</Panes>
		</Column>
	);
}

// ── The row cells ───────────────────────────────────────────────────────

// A part is one Section of the rows a class set names, drawn in the scene's state:
// its rows at rest, its painted rows loading (over the loaded ones when `pair`
// sets the paint against what it stands in for), the first row current when
// selected.
interface Part {
	// The rows, given the page's own path, which a current row links to.
	rows: (here: string) => Row[];
	// The label of the act the part holds pending: pressed once drawn, into an
	// act that never settles.
	pressed?: string;
}

const PARTS = {
	deploys: { rows: () => DEPLOYS },
	issues: { rows: issues },
	invites: { rows: () => INVITES },
	stages: { rows: () => STAGES },
	steps: { rows: () => STEPS, pressed: "Request review" },
	sources: { rows: () => SOURCES },
	entries: { rows: () => ENTRIES },
	changes: { rows: () => CHANGES },
	ticks: { rows: () => TICKS },
	hops: { rows: () => HOPS },
	legs: { rows: () => LEGS },
	marks: { rows: () => MARKS },
	badges: { rows: () => BADGES },
	lines: { rows: () => LINES },
	imports: { rows: () => IMPORTS, pressed: "Import" },
	notes: { rows: () => NOTES },
	settings: { rows: () => SETTINGS },
	factChanges: { rows: () => FACT_CHANGES },
	files: { rows: () => FILES },
} satisfies Record<string, Part>;
type PartName = keyof typeof PARTS;

// The parts a class set names, by the class set's name or its family's: the first match
// wins, a class set naming none draws a list Pane's rows (the first row current).
const CLASS_SET_PARTS: ReadonlyArray<readonly [string, readonly PartName[]]> = [
	["ROW_TITLE.lines.dim", ["hops"]],
	// A tree's rails (`TREE_RAIL`, `TREE_BLEED`, single class sets) stand beside the
	// name form.
	["ROW_TITLE.lines.name", ["deploys", "legs"]],
	["ROW_TITLE", ["deploys"]],
	["ROW_STEP", ["imports"]],
	["CHANGE_MARK", ["changes", "factChanges"]],
	["CHECKBOX", ["ticks"]],
	["CHIP", ["deploys"]],
	["ICON", ["deploys"]],
	["BUTTON", ["steps"]],
	["FIELD", ["sources"]],
	["TEXT.role.meta", ["deploys", "marks", "badges", "lines"]],
	["TEXT.role.code", ["settings"]],
	["TEXT_STRONG", ["settings"]],
	["LINK", ["settings"]],
	["AVATAR", ["issues"]],
	["STATUS_DOT", ["stages", "settings"]],
	["STATE_CHIP", ["stages", "settings"]],
	["SPINNER", ["stages"]],
	["LINE_BOX", ["notes"]],
	["FILE", ["files"]],
];

// A line box is what the paint fills, so its class set draws the painted rows over
// the loaded rows they stand in for, at rest too.
const waits = (classSet: string) => classSet.startsWith("LINE_BOX");

// The first list row current, as the open record is.
const current = (rows: Row[]): Row[] =>
	rows.map((row, at) =>
		at === 0 && "title" in row ? { ...row, selected: true } : row,
	);

function drawPart(scene: ShowcaseScene, name: PartName, pair: boolean) {
	const part: Part = PARTS[name];
	const { state } = scene;
	const all =
		name === "files" && state === "selected"
			? openFiles(location.pathname)
			: part.rows(location.pathname);
	const held = (drawn: ReactNode) =>
		part.pressed === undefined ? (
			drawn
		) : (
			<Pressed label={part.pressed}>{drawn}</Pressed>
		);
	if (state === "loading" || (pair && state === "rest"))
		return held(
			<>
				<Section
					items={
						name === "marks"
							? // The waiting rows take their shape from a feed's mapping of a
								// sample record, whose status is a region with nothing in it.
								itemsAt(`${scene.id}/${name}`, "loading", ITEMS).at((items) =>
									items.map(rowOf),
								)
							: itemsAt(`${scene.id}/${name}`, "loading", all)
					}
				/>
				{pair ? <Section items={all} /> : null}
			</>,
		);
	if (name === "files")
		return (
			<>
				<Section items={all} />
				{state === "rest" ? (
					<div className="flex flex-col gap-section w-list max-w-full px-page">
						<Section items={REVIEW} />
						<Section items={CHIPPED} />
					</div>
				) : null}
			</>
		);
	// A tree's head counts its top-level rows: docs/architecture/ui-core/layout.md, "Head". Held by ui-core's `listedRows` test.
	return held(
		<Section
			title={name === "legs" ? "Steps" : undefined}
			items={state === "selected" ? current(all) : all}
		/>,
	);
}

// Every shape a row holds, loaded, then each shape painted: a Section of its
// own over items that never arrive, whose selector maps a record to that row,
// so its waiting rows paint in the row's regions, a file row's as a file row.
const SHAPED = [...SHAPES, ...FACTS, ...REVIEW, ...CHIPPED, ...LINES];

function Shapes(props: { id: string }) {
	return (
		<>
			<Section items={SHAPED} />
			{SHAPED.map((row, at) => (
				<Section
					key={row.key ?? `row-${at}`}
					items={itemsAt<Row>(`${props.id}/shape-${at}`, "loading", []).at(
						(list) => list.map(() => row),
					)}
				/>
			))}
		</>
	);
}

// By class set. The heading class set draws the Section's own shapes in every state; the
// body class set draws a page of sheets in the states a read puts them in; every
// other class set draws the rows it names, loaded, painted and current.
export function drawSection(scene: ShowcaseScene) {
	const classSet = scene.classSet.name;
	const { state } = scene;
	if (isPaint(scene))
		return state === "rest" ? (
			<Wide>
				<Shapes id={scene.id} />
			</Wide>
		) : undefined;
	const reads = readsAt(scene.id);
	const second = readsAt(`${scene.id}/2`);
	if (classSet === HEADING) {
		if (isHeld(state)) return <Held reads={reads} state={state} />;
		if (state === "error")
			return (
				<>
					<Failed first={reads} second={second} />
					<Wide>
						<Ended id={scene.id} state="error" />
						<FailedFacts id={scene.id} />
					</Wide>
				</>
			);
		if (state === "empty")
			return (
				<>
					<Nothing first={reads} second={second} />
					<Wide>
						<Section
							title="Webhooks"
							description="Where Acme posts deploy events."
							read={readsAt(`${scene.id}/3`).empty}
							empty={{ act: { label: "Add endpoint", onAct: act } }}
						/>
						<Section
							title="Awaiting review"
							read={readsAt(`${scene.id}/4`).empty}
							empty={{ sentence: "Nothing awaits review." }}
						/>
						<Section
							title="Reviews"
							description="Who looked at this deploy."
							read={readsAt(`${scene.id}/5`).empty}
						/>
						<Section
							title="Reviewers"
							description="Who looked at this deploy."
							items={readsAt(`${scene.id}/6`).empty.at(named)}
						/>
						<Ended id={scene.id} state="empty" />
					</Wide>
				</>
			);
		if (state === "disabled")
			// An icon act carries no reason: the blocked scene draws the act as
			// it stands, untouched and touched.
			return (
				<Wide>
					<Members />
					<TouchedContext value={TOUCHED}>
						<Members />
					</TouchedContext>
				</Wide>
			);
		if (state === "loading") return <Waiting reads={reads} />;
		if (state === "more") return <More id={scene.id} />;
		return (
			<Wide>
				<Members />
				<Section title="Devices" act={INVITE} read={reads.ready}>
					<StandInCard />
				</Section>
				<Section title="Memory" description="What the workspace remembers.">
					<StandInCard />
				</Section>
				<Section title="People" items={STAND_INS} />
				<Starting />
				<Progressing />
				<Scrambling />
				<LongQuoted />
				<LongTokens />
			</Wide>
		);
	}
	if (classSet === "TEXT.role.body")
		return state === "more" ||
			isHeld(state) ||
			state === "disabled" ? undefined : (
			<Library scene={scene} />
		);
	// A `MENU` class set draws the head's `more` menu open, in a Gate: the popover
	// on the desktop, the sheet on touch.
	if (classSet.startsWith("MENU"))
		return state === "rest" ? (
			<Stage contain={scene.density === "touch"} ready={openMore}>
				<Gate title="Members">
					<Section title="People" more={MENU} items={STAND_INS} />
				</Gate>
			</Stage>
		) : undefined;
	if (state === "error")
		return classSet.startsWith("FIELD.state.error") ? (
			<Page>
				<Section
					items={SOURCES.filter(
						(row) => "entry" in row && row.entry?.error !== undefined,
					)}
				/>
			</Page>
		) : undefined;
	if (state !== "rest" && state !== "loading" && state !== "selected")
		return undefined;
	const names = CLASS_SET_PARTS.find(([prefix]) =>
		classSet.startsWith(prefix),
	)?.[1] ?? ["issues" as const];
	const folds = classSet === "ICON.fit.body";
	const destructive = classSet.endsWith(".act.destructive");
	// The badges class set adds a one-line row on a list of its own, as wide as
	// the row's one-line width (`rowOneLine`), so its badges follow the title on
	// its line.
	const oneLine = names.includes("badges") && state !== "loading";
	return (
		<>
			<Page>
				{names.map((name) => (
					<div key={name} className="contents">
						{drawPart(scene, name, waits(classSet))}
					</div>
				))}
				{state === "rest" && destructive ? (
					<Section
						title="Archived"
						act={{
							icon: "Trash2",
							label: "Delete all",
							onAct: act,
							destructive: true,
						}}
						items={STAND_INS}
					/>
				) : null}
				{state === "rest" && folds ? (
					<>
						<Section
							title="In progress"
							folded={false}
							act={{ icon: "Plus", label: "Add", onAct: act }}
							items={STAND_INS}
						/>
						<Section
							title="Done"
							folded
							act={{ icon: "Plus", label: "Add", onAct: act }}
							items={STAND_INS}
						/>
						{/* A folding title that wraps on a phone: its count stays with its
					last word and its description stands under it. */}
						<Section
							title="Allowed hosts · the sites a build may fetch"
							description="The sites a build may fetch on its own."
							folded
							items={STAND_INS}
						/>
						{/* A name of hyphens wider than a phone: it breaks after a hyphen,
					never before one, so no line starts on a hyphen. */}
						<Section
							title="A-repository-with-a-name-long-enough-to-wrap"
							items={STAND_INS}
						/>
					</>
				) : null}
			</Page>
			{oneLine ? (
				<div style={{ width: rowOneLine() }}>
					<Section items={ONE_LINE} />
				</div>
			) : null}
		</>
	);
}
