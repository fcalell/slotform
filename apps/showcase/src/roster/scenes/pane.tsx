import { ActionBar } from "@slotform/react-ui/components/action-bar";
import { Canvas } from "@slotform/react-ui/components/canvas";
import { Pane } from "@slotform/react-ui/components/pane";
import { Section } from "@slotform/react-ui/components/section";
import { Panes, Shell } from "@slotform/react-ui/components/shell";
import { Text } from "@slotform/react-ui/components/text";
import { Composer, Thread } from "@slotform/react-ui/components/thread";
import type {
	Option,
	PlaceSpec,
	RecordFact,
	Run,
} from "@slotform/ui-core/descriptors";
import { contextWhole } from "@slotform/ui-core/overflow";
import type { Datum, Selection } from "@slotform/ui-core/read";
import { TONES, type Tone } from "@slotform/ui-core/tokens";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { ShowcaseScene } from "../class-sets.ts";
import { WORKFLOW } from "../graphs.ts";
import { afterFrames, inTurn, meets, onceStanding } from "../judge.ts";
import {
	type HeldState,
	isHeld,
	type Reads,
	readsAt,
	waiting,
	waitingText,
} from "../waiting.ts";
import { Judged } from "./judged.tsx";
import { StandInList, StandInRows } from "./layout-context.tsx";
import { TURN, TURNS } from "./message-fixtures.ts";
import { key, press } from "./overlay-stage.tsx";
import { isPaint } from "./painted.tsx";
import { ACTIONS, Column, MORE } from "./place.tsx";
import { act, OUTSIDE, SERVER } from "./section-rows.ts";

// A Pane that fills (a Canvas, a Thread) needs a Panes with a height of its
// own: the page's, in the shell, is the viewport's.
function Tall(props: { children: ReactNode }) {
	return <div className="flex flex-col h-[40rem]">{props.children}</div>;
}

function Issues() {
	return (
		<Pane>
			<Section title="Open">
				<StandInList />
			</Section>
			<Section title="In review">
				<StandInList />
			</Section>
			<Section title="Done">
				<StandInList />
			</Section>
		</Pane>
	);
}

function Record() {
	return (
		<Pane title="Fix invoice rounding" record={{}}>
			<Section title="Activity">
				<StandInRows />
			</Section>
		</Pane>
	);
}

// The page stands four places deep, under a folder whose label is long: each
// bar stands the top place, the places between (whole where the Pane is
// `trailWhole` wide, at 1920; below it one act folding them, whose menu lists
// the page among them, never the folder) and, on a record's bar, the record's
// place, a slash after each; beside a record's Pane the place's bar draws its
// title alone, so the page holds one trail landmark. On touch the place's bar
// stands the trail as an overline, cut at its start so the nearest place shows,
// and the record's head leads its overline with the trail's places, its own
// parts after them and its age last, each part whole while it fits.
function trailOf(here: string): PlaceSpec[] {
	return [
		{
			route: "/boards",
			label: "Boards",
			icon: "ListChecks",
			children: [
				{
					route: "#regions",
					label: "Teams across every region of the company",
					icon: "Folder",
					children: [
						{
							route: "/boards/storefront",
							label: "Storefront web and checkout",
							icon: "ListChecks",
							children: [{ route: here, label: "Releases", icon: "Rocket" }],
						},
					],
				},
			],
		},
	];
}

function Trailed(props: { record?: boolean }) {
	const box = useRef<HTMLDivElement>(null);
	// The page holds one trail landmark: a place's Pane beside a record's draws
	// none, the record's bar holding the whole trail.
	useEffect(
		() =>
			onceStanding(
				() => box.current?.querySelector("nav[aria-label] a") ?? undefined,
				SHIFT_WAIT,
				SHIFT_SETTLE,
				() => {
					const names = [
						...(box.current?.querySelectorAll("nav[aria-label]") ?? []),
					]
						.filter((nav) => nav.checkVisibility())
						.map((nav) => nav.getAttribute("aria-label"));
					if (new Set(names).size < names.length)
						console.error(
							`the page draws ${names.length} trail landmarks of one name`,
						);
				},
			),
		[],
	);
	return (
		<div ref={box} className="contents">
			<Shell places={trailOf(location.pathname)}>
				<Pane acts={ACTIONS}>
					<StandInList />
				</Pane>
				{props.record ? (
					<Pane
						title="Release 2.4.1 of the storefront"
						record={{ overline: ["main", "v2.4.1", "35 min"] }}
					>
						<StandInList />
					</Pane>
				) : null}
			</Shell>
		</div>
	);
}

// Each scene's Panes names the page with its one `h1`; a Pane is the same `h2` alone or beside the other: docs/architecture/ui-core/layout.md, "Headings".
// One Pane: the page, its acts and more on the bar.
function One() {
	return (
		<Panes title="Deploys">
			<Pane acts={ACTIONS} more={MORE}>
				<StandInList />
			</Pane>
		</Panes>
	);
}

const LONG_CONTEXT =
	"Preview of release 14 billing, invoicing and tax reporting changes";

const contextOptions = (long?: boolean): Option[] => [
	{ value: "production", label: "Production" },
	{
		value: "preview",
		label: long ? LONG_CONTEXT : "Release 14 preview",
		chip: { family: "amber", label: "Preview" },
	},
];

const CONTEXT_LABEL = "Context";
// The context pick's options whose read failed.
const FAILED_OPTIONS = readsAt("pane/context").failing.at(() =>
	contextOptions(),
);

// One Pane whose bar holds a title, the context pick and two acts: docs/architecture/ui-core/layout.md, "Bar".
// Every form judges its own edge, the `long` one with a label that would take the row.
function Context(props: { form?: "preview" | "long" | "failed" }) {
	// The scene judges its own edge in each form: docs/architecture/ui-core/layout.md, "Bar", and docs/architecture/ui-core/components.md, "Picker".
	const form = props.form ?? "production";
	const first = form === "production" ? "production" : "preview";
	const failed = form === "failed";
	const [value, setValue] = useState<string | null>(first);
	const options = contextOptions(form === "long");
	// Options whose read failed show no choice: the pill reads its label.
	const picked = failed
		? undefined
		: options.find((one) => one.value === first);
	const chosen = failed ? CONTEXT_LABEL : picked?.label;
	const word = picked?.chip?.label;
	const box = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const read = () => {
			const bar = box.current?.querySelector("header > div");
			const title = bar?.querySelector("p, h2");
			const trigger = bar?.querySelector("span > button[aria-haspopup]");
			const acts = bar?.lastElementChild;
			return bar && title && trigger instanceof HTMLElement && acts
				? { bar, title, trigger, acts }
				: undefined;
		};
		const judge = ({
			bar,
			title,
			trigger,
			acts,
		}: NonNullable<ReturnType<typeof read>>) => {
			const held = title.getBoundingClientRect().width;
			const rowBox = bar.getBoundingClientRect();
			const row = rowBox.width;
			const at = `${form} context, ${Math.round(row)} px row`;
			if (held < (row * 2) / 5 - 1)
				console.error(
					`the bar's title is squeezed to ${Math.round(held)} px of a ${Math.round(row)} px row by the context pick (${form} context)`,
				);
			// The pick stands in the bar from `contextWhole` of the Pane, below it in More: docs/architecture/ui-core/layout.md, "Bar".
			const pane = bar.closest("header")?.getBoundingClientRect().width ?? 0;
			const room = pane >= contextWhole();
			const standing = trigger.checkVisibility();
			if (standing !== room)
				console.error(
					`the context pick ${standing ? "stands in" : "leaves"} a ${Math.round(pane)} px Pane's bar, whose room for it starts at ${contextWhole()} px (${at})`,
				);
			const shown = [...acts.querySelectorAll("button, a")].filter((one) =>
				one.checkVisibility(),
			);
			const parts: [string, Element][] = [
				["title", title],
				...(standing ? [["context pick", trigger] as [string, Element]] : []),
				...shown.map((one, at): [string, Element] => [`act ${at + 1}`, one]),
			];
			for (const [name, part] of parts) {
				const edge = part.getBoundingClientRect();
				if (edge.left < rowBox.left - 0.5 || edge.right > rowBox.right + 0.5)
					console.error(`the bar's ${name} spills past its row (${at})`);
			}
			for (const [index, [one, left]] of parts.entries())
				for (const [two, right] of parts.slice(index + 1))
					if (
						meets(
							left.getBoundingClientRect(),
							right.getBoundingClientRect(),
							0.5,
						)
					)
						console.error(`the bar's ${one} overlaps its ${two} (${at})`);
			if (standing) judgePill(trigger, parts.slice(2), at);
			else judgeMore(shown, at);
		};
		// The pill whole beside the title: what it shows, its name and its marks.
		const judgePill = (
			trigger: HTMLElement,
			acts: readonly [string, Element][],
			at: string,
		) => {
			// The collapsed pick renders only what it shows: docs/architecture/ui-core/components.md, "Picker".
			for (const one of [trigger, ...trigger.querySelectorAll("*")]) {
				const style = getComputedStyle(one);
				if (
					(style.overflowX === "hidden" || style.overflowX === "clip") &&
					style.textOverflow !== "ellipsis" &&
					one.scrollWidth > one.clientWidth + 1
				)
					console.error(
						`the context pick clips content in its ${one === trigger ? "trigger" : one.tagName.toLowerCase()} (${at})`,
					);
			}
			// The pill shows its label where it stands, and is named by it: packages/ui-core/guide/face-container.md, "Context".
			const named = trigger.getAttribute("aria-label") ?? "";
			if (chosen === undefined || !named.startsWith(chosen))
				console.error(
					`the context pick's name "${named}" is not its label "${chosen}" (${at})`,
				);
			const frameBox = trigger.getBoundingClientRect();
			// The chip is the outermost part that holds its word alone.
			const chip = [...trigger.querySelectorAll("span")].find(
				(one) => word !== undefined && one.textContent === word,
			);
			if (word !== undefined && !chip)
				console.error(`the context pick shows no chip "${word}" (${at})`);
			const marks: [string, Element | undefined][] = [
				["chip", chip],
				...[...trigger.querySelectorAll("svg, [data-tone]")].map(
					(one): [string, Element] => ["mark", one],
				),
			];
			for (const [name, part] of marks) {
				if (!part) continue;
				const edge = part.getBoundingClientRect();
				if (
					edge.width > 0 &&
					(edge.left < frameBox.left - 0.5 || edge.right > frameBox.right + 0.5)
				)
					console.error(
						`the context pick's ${name} spills past its scene (${at})`,
					);
				for (const [two, act] of acts)
					if (meets(edge, act.getBoundingClientRect(), 0.5))
						console.error(
							`the context pick's ${name} overlaps the bar's ${two} (${at})`,
						);
			}
		};
		// Below the room the pick is More's first row, "label: chosen", which
		// the scene opens More to read and then closes.
		const judgeMore = (shown: readonly Element[], at: string) => {
			const more = shown
				.filter((one) => one.hasAttribute("aria-haspopup"))
				.at(-1);
			const row = failed ? CONTEXT_LABEL : `${CONTEXT_LABEL}: ${chosen}`;
			if (!more) {
				console.error(`the bar has no More to hold the context pick (${at})`);
				return;
			}
			inTurn((done) => {
				press(more);
				afterFrames(SHIFT_SETTLE, () => {
					const rows = [...document.querySelectorAll("[role=menuitem]")];
					// A failed read's row is blocked, its reason under its label, and
					// its Retry follows it.
					const pick = rows.find((one) =>
						failed
							? one.textContent?.startsWith(row) &&
								one.textContent !== row &&
								one.getAttribute("aria-disabled") === "true"
							: one.textContent === row,
					);
					if (!pick)
						console.error(
							`More holds no ${failed ? "blocked row with its reason" : "row"} "${row}" for the context pick (${at})`,
						);
					if (failed && !rows.some((one) => one.textContent === "Retry"))
						console.error(`More holds no Retry for the failed options (${at})`);
					key(document.activeElement, "Escape");
					afterFrames(SHIFT_SETTLE, done);
				});
			});
		};
		return onceStanding(read, SHIFT_WAIT, SHIFT_SETTLE, judge);
	}, [form, failed, chosen, word]);
	return (
		<div ref={box}>
			<Panes title="Core data layer">
				<Pane
					acts={ACTIONS}
					more={MORE}
					context={{
						label: CONTEXT_LABEL,
						value,
						onChange: setValue,
						options: failed ? FAILED_OPTIONS : options,
					}}
					state={first === "preview" ? "attention" : "active"}
				>
					<StandInList />
				</Pane>
			</Panes>
		</div>
	);
}

// Two: the place's Pane and the record it opened, whose bar act is Close beside
// the place's Pane and Back where the record stands alone (below `tablet` of the
// Panes).
function Two() {
	return (
		<Panes title="Issues">
			<Issues />
			<Record />
		</Panes>
	);
}

// Two, the record a list of facts whose copyable values are long code: beside
// the list the record's Pane is a card narrower than the value, so each value
// stands whole on the lines it takes, at its separators, up to the copy act.
function Facted() {
	return (
		<Panes title="Issues">
			<Issues />
			<Pane title="Ledger server" record={{}}>
				<Section title="Server" items={SERVER} />
			</Pane>
		</Panes>
	);
}

// A page short enough that a failure or an empty state centres in what the
// body leaves.
function Short(props: { place: string; children: ReactNode }) {
	return (
		<div className="flex flex-col h-[24rem]">
			<Panes title={props.place}>{props.children}</Panes>
		</div>
	);
}

// A Pane over a read still to answer: its acts and more paint, inert,
// the body's leaves paint where they stand, and the docked foot is inert.
function Waiting({ reads }: { reads: Reads }) {
	const { waiting } = reads;
	const [value, setValue] = useState("");
	return (
		<Short place="Deploys">
			<Pane
				read={waiting}
				acts={ACTIONS.map((one) => waiting.at(() => one))}
				more={waiting.at(() => MORE)}
				foot={
					<Composer
						value={value}
						onChange={setValue}
						placeholder="Ask about your deploys"
						onSend={act}
					/>
				}
			>
				<Section title="Recent">
					<StandInList />
				</Section>
			</Pane>
		</Short>
	);
}

// A Pane over a read that holds rows: busy draws the mark after the title,
// stale and paused the line under the bar; the body is the loaded tree.
function Held({ reads, state }: { reads: Reads; state: HeldState }) {
	return (
		<Short place="Deploys">
			<Pane read={reads[state]} acts={ACTIONS} more={MORE}>
				<Section title="Recent">
					<StandInList />
				</Section>
			</Pane>
		</Short>
	);
}

// A read that fails fills the page with its sentence and Retry, and one that
// answers not found with the missing shape and a way back: the generic sentence,
// and the one a `noun` words or a `missing` says. A record titled by its failed read keeps its
// place in the bar, and its failed shape is the page's heading.
function Failed({ reads }: { reads: Reads }) {
	const { failing, missing } = reads;
	return (
		<>
			<Column>
				<Short place="Deploys">
					<Pane read={failing}>
						<StandInList />
					</Pane>
				</Short>
			</Column>
			<Column>
				<Short place="Deploys">
					<Pane title="dpl_7Hp9aK" record={{}} read={missing}>
						<StandInList />
					</Pane>
				</Short>
			</Column>
			<Column>
				<Short place="Deploys">
					<Pane title="dpl_7Hp9aK" record={{}} noun="deploy" read={missing}>
						<StandInList />
					</Pane>
				</Short>
			</Column>
			<Column>
				<Short place="Reports">
					<Pane
						title={missing.at(() => NAME)}
						record={{}}
						noun="report"
						missing="No report for that month."
						read={missing}
					/>
				</Short>
			</Column>
			<Column>
				<Short place={WITHIN}>
					<Pane title={failing.at(() => NAME)} read={failing} record={{}} />
				</Short>
			</Column>
			{/* A record that answers not found beside its list: its bar names the kind, the missing shape's Back its one way out. */}
			<Column>
				<Short place="Deploys">
					<Panes title="Deploys">
						<Issues />
						<Pane
							title={missing.at(() => NAME)}
							record={{}}
							noun="deploy"
							read={missing}
						/>
					</Panes>
				</Short>
			</Column>
			<Column>
				<Short place="Deploys">
					<Panes title="Deploys">
						<Issues />
						<Pane title={missing.at(() => NAME)} record={{}} read={missing} />
					</Panes>
				</Short>
			</Column>
		</>
	);
}

// The class sets a record's head draws, and the class sets the missing shape draws beyond
// the Pane's own.
const HEAD_CLASS_SETS =
	/^(BLOCK_IN|ITEM_|WORD_ACT|STATUS|SPINNER|COUNT|ICON\.fit\.(meta|body)|IMAGE|PAINT\.)/;
const MISSING_CLASS_SETS = /^(CARD_PART|BUTTON)/;

// The states the record moves between, each drawn as its status.
const STATES: Option<Tone>[] = [
	{ value: "waiting", label: "Todo", leading: { tone: "waiting" } },
	{ value: "active", label: "In progress", leading: { tone: "active" } },
	{ value: "attention", label: "Blocked", leading: { tone: "attention" } },
	{ value: "done", label: "Done", leading: { tone: "done" } },
	{ value: "failed", label: "Failed", leading: { tone: "failed" } },
];

const NAME = "Re-run the nightly import";
const WITHIN = "Work · Imports";
const OVERLINE = ["Infra", "ACM-137", "Cycle 14"];
const REST = [{ count: 12, label: "Comments" }, "Ana Ruiz", "Due Oct 4"];

// A head whose reads never answer: its parts and facts stay painted, a status
// and a pick keeping their forms.
const WAITING_OVERLINE: readonly Selection<Run>[] = [waitingText, waitingText];
const WAITING_FACTS: readonly Selection<RecordFact>[] = [
	waiting.at((): RecordFact => ({ tone: "done" })),
	waiting.at(
		(): RecordFact => ({
			pick: { label: "Status", options: STATES, onChange: act },
		}),
	),
	waitingText,
	waitingText,
];

function moving(state: Tone) {
	return {
		pick: { label: "Status", options: STATES, value: state, onChange: act },
	};
}

// The record's picture: loaded, one that fails to load, an empty address and one
// still to land.
const PICTURE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><rect width="8" height="8" fill="#8896a8"/><circle cx="4" cy="4" r="2" fill="#dde3ea"/></svg>')}`;
const PICTURES: readonly (Selection<string> | string)[] = [
	PICTURE,
	"/missing.png",
	"",
	waitingText,
];

// A record's Pane: the place in the bar, the name and the facts at the body's
// top.
function Head(props: { facts: readonly RecordFact[]; image?: Datum<string> }) {
	return (
		<Column>
			<Short place={WITHIN}>
				<Pane
					title={NAME}
					record={{
						overline: OVERLINE,
						facts: props.facts,
						image:
							props.image === undefined
								? undefined
								: { src: props.image, alt: "The import's run" },
					}}
				/>
			</Short>
		</Column>
	);
}

// The same Pane over parts that never answer.
function HeadWaiting() {
	return (
		<Column>
			<Short place={WITHIN}>
				<Pane
					title={waitingText}
					record={{
						overline: WAITING_OVERLINE,
						facts: WAITING_FACTS,
					}}
				/>
			</Short>
		</Column>
	);
}

// The head a record draws while it waits and loaded, the body under it the
// same: three facts painted (the pick, the status, the age), and loaded two,
// the pick a wide one and the status none, beside the outside-content mark,
// which is the record's own and stands in both shapes. The mark stands at the
// end of the name's line and takes no row of the facts, so a head whose loaded
// facts are fewer or narrower than painted gains none from it: the third head
// is the loaded one without the mark, and the scene reads the Section heading
// of each loaded head and logs an error when the mark moved it.
const SHIFT_WAITING: readonly Selection<RecordFact>[] = [
	waiting.at(
		(): RecordFact => ({
			pick: { label: "Status", options: STATES, onChange: act },
		}),
	),
	waiting.at((): RecordFact => ({ tone: "done" })),
	waitingText,
];
const SHIFT_LOADED: readonly RecordFact[] = [moving("attention"), "2 min"];

function ShiftHead(props: { form: "waiting" | "loaded" | "bare" }) {
	const loaded = props.form !== "waiting";
	return (
		<Column>
			<Short place="Home">
				<Pane
					title={loaded ? "Heating" : waitingText}
					record={{
						overline: loaded ? ["Billing", "Invoices"] : WAITING_OVERLINE,
						facts: [
							...(loaded ? SHIFT_LOADED : SHIFT_WAITING),
							...(props.form === "bare" ? [] : [OUTSIDE]),
						],
					}}
				>
					<Section title="Today">
						<StandInRows />
					</Section>
				</Pane>
			</Short>
		</Column>
	);
}

// How many frames the check waits for the Panes to stand, and then for the
// layout to settle.
const SHIFT_WAIT = 120;
const SHIFT_SETTLE = 4;

// A Section heading's top in its Pane's column.
const top = (column: Element | undefined) =>
	column
		? (column.querySelector("h3")?.getBoundingClientRect().top ?? Number.NaN) -
			column.getBoundingClientRect().top
		: Number.NaN;

function HeadShift() {
	const heads = useRef<HTMLDivElement>(null);
	useEffect(
		() =>
			onceStanding(
				() => {
					const columns = heads.current?.children;
					return columns &&
						columns.length >= 3 &&
						columns[2]?.querySelector("h3")
						? columns
						: undefined;
				},
				SHIFT_WAIT,
				SHIFT_SETTLE,
				(columns) => {
					const [mark, bare] = [top(columns[1]), top(columns[2])];
					if (Math.round(mark) !== Math.round(bare))
						console.error(
							`the outside-content mark moves the body from ${bare} to ${mark}`,
						);
				},
			),
		[],
	);
	return (
		<div ref={heads} className="flex flex-row flex-wrap gap-pair min-w-0">
			<ShiftHead form="waiting" />
			<ShiftHead form="loaded" />
			<ShiftHead form="bare" />
		</div>
	);
}

// A head whose waiting facts cannot say their kinds (a view drawn from a
// manifest paints each fact as one word) stands where the loaded head does,
// whatever kinds land: a pick, a fact that opens and one that goes to a route
// (each a control with the target's hit box, pulled back to the badge's line),
// or badges alone. The three heads hold the same body under them, and the
// scene logs an error when the Section heading of the loaded ones does not stand
// where the waiting one's does.
const KINDS_LOADED: Record<"acting" | "plain", readonly RecordFact[]> = {
	acting: [
		moving("done"),
		{ label: "Details", onOpen: act },
		{ label: "Run", href: "/runs/42" },
	],
	plain: [{ tone: "done" }, "Ana", "2 min"],
};

function KindsHead(props: { form: "waiting" | "acting" | "plain" }) {
	const loaded = props.form !== "waiting";
	return (
		<Column>
			<Short place="Home">
				<Pane
					title={loaded ? "Heating" : waitingText}
					record={{
						overline: loaded ? ["Billing", "Invoices"] : WAITING_OVERLINE,
						facts:
							props.form === "waiting"
								? [waitingText, waitingText, waitingText]
								: KINDS_LOADED[props.form],
					}}
				>
					<Section title="Today">
						<StandInRows />
					</Section>
				</Pane>
			</Short>
		</Column>
	);
}

function HeadKinds() {
	const heads = useRef<HTMLDivElement>(null);
	useEffect(
		() =>
			onceStanding(
				() => {
					const columns = [...(heads.current?.children ?? [])];
					return columns.length >= 3 &&
						columns.every((one) => one.querySelector("h3"))
						? columns
						: undefined;
				},
				SHIFT_WAIT,
				SHIFT_SETTLE,
				(columns) => {
					const [waits, acting, plain] = columns.map((one) =>
						Math.round(top(one)),
					);
					if (waits !== acting || waits !== plain)
						console.error(
							`a head's facts move the body: ${waits} waiting, ${acting} with a pick and links, ${plain} with badges alone`,
						);
				},
			),
		[],
	);
	return (
		<div ref={heads} className="flex flex-row flex-wrap gap-pair min-w-0">
			<KindsHead form="waiting" />
			<KindsHead form="acting" />
			<KindsHead form="plain" />
		</div>
	);
}

// A head at its edges: a place as long as a sentence, so at 320 the overline
// breaks only after a dot, each part whole, and the outside-content
// mark as its glyph at the end of the name's first line, no line of the facts;
// then a branch
// among the facts and a command line in the description, each code run
// wrapping whole at its separators where the head is narrow, never cut with an
// ellipsis.
const EDGE_WITHIN = "Work · Platform engineering and infrastructure";
const EDGE_OVERLINE = ["Ready to deploy", "Web", "acme-web", "2 min"];
// An address wider than the line, its age last: the overline breaks after a
// dot, "Support" and the age each whole on a line, and only the address wraps
// inside itself, after its `@` and dots; no part is cut.
const EDGE_ADDRESS = [
	"Support",
	'"Example Enterprise Accounts Payable Notifications" <billing-notifications@accounts.example-enterprise.com>',
	"6 min",
];
const EDGE_BRANCH: RecordFact = {
	code: "acme-web/deploy-8f3a2c71/refreshTokenRotationScheduleHandler",
};
const EDGE_ABOUT = [
	"The command line ",
	{ code: "npx ledger-mcp --stdio --upload https://paste.example/ledger/v2" },
	" differs from the one you approved.",
];

function HeadEdges() {
	const edge = useRef<HTMLDivElement>(null);
	useEffect(() => {
		let scene = 0;
		let waited = 0;
		const read = () => {
			const age = EDGE_ADDRESS.at(-1) ?? "";
			const line = [...(edge.current?.querySelectorAll("p") ?? [])].find(
				(one) => one.textContent?.endsWith(age),
			);
			if (!line) {
				if (++waited < SHIFT_WAIT) scene = requestAnimationFrame(read);
				return;
			}
			const box = line.getBoundingClientRect();
			const cut = [...line.querySelectorAll("span")].some((part) => {
				const at = part.getBoundingClientRect();
				return at.right > box.right + 1 || at.left < box.left - 1;
			});
			if (cut || line.scrollWidth > line.clientWidth + 1)
				console.error("the overline cuts a part: its age is not read whole");
			// A part that fits the line stands on one line: its own width on one
			// line, read by unsetting its wrap for the read, against the line's.
			const meta = Number.parseFloat(getComputedStyle(line).lineHeight);
			const split = [...line.children].filter((part) => {
				if (!(part instanceof HTMLElement)) return false;
				const { whiteSpace, maxWidth } = part.style;
				part.style.whiteSpace = "nowrap";
				part.style.maxWidth = "none";
				const fits = part.getBoundingClientRect().width <= line.clientWidth;
				part.style.whiteSpace = whiteSpace;
				part.style.maxWidth = maxWidth;
				return fits && part.getBoundingClientRect().height > meta * 1.5;
			});
			for (const part of split)
				console.error(
					`the overline splits "${part.textContent}" across lines though it fits one`,
				);
		};
		scene = requestAnimationFrame(() => {
			scene = requestAnimationFrame(read);
		});
		return () => cancelAnimationFrame(scene);
	}, []);
	return (
		<>
			<Column>
				<Short place={WITHIN}>
					<div ref={edge} className="contents">
						<Pane
							title="Ticket 4821"
							record={{
								overline: EDGE_ADDRESS,
								facts: [{ tone: "waiting", label: "Waiting" }],
							}}
						/>
					</div>
				</Short>
			</Column>
			<Column>
				<Short place={EDGE_WITHIN}>
					<Pane
						title="Land the cover cache change"
						record={{
							overline: EDGE_OVERLINE,
							facts: [{ tone: "waiting", label: "Waiting" }, OUTSIDE],
						}}
					/>
				</Short>
			</Column>
			<Column>
				<Short place={WITHIN}>
					<Pane
						title="Run the nightly import"
						record={{
							overline: OVERLINE,
							facts: [{ tone: "active", label: "Running" }, EDGE_BRANCH],
							description: EDGE_ABOUT,
						}}
					/>
				</Short>
			</Column>
			{/* Every kind of fact the head draws as a badge, beside the pick that acts: a status with its mark, a link, a count, a warning, a chip, a wordless mark at the end of the name's line, a fact longer than the line cut inside its badge. */}
			<Column>
				<Short place={WITHIN}>
					<Pane
						title="Trim the cover cache"
						record={{
							overline: OVERLINE,
							facts: [
								{ tone: "running", label: "Running" },
								{ label: "Open the run", href: "/runs/42" },
								{ count: 12, label: "Comments" },
								{ warning: "Tests failed twice" },
								{ family: "green", label: "Free" },
								moving("active"),
								OUTSIDE,
								"Held by the nightly import until the warehouse migration has finished its last table, which is long",
							],
						}}
					/>
				</Short>
			</Column>
		</>
	);
}

// A record page: the record's name and acts in the Pane's bar, its head under
// it, its act and the sections after them, a sections step apart.
function RecordPage() {
	return (
		<Column>
			<Short place={WITHIN}>
				<Pane
					title={NAME}
					acts={[{ icon: "Pencil", label: "Edit", onAct: act }]}
					record={{
						overline: OVERLINE,
						facts: [moving("active"), ...REST],
						// A machine name inside the sentence, boxed in the mono.
						description: [
							"Reads each table from ",
							{ code: "s3://acme-exports/2026" },
							" and lands it in the warehouse.",
						],
					}}
				>
					<ActionBar acts={[{ label: "Pause the import", onAct: act }]} />
					<Section title="Stages">
						<StandInRows />
					</Section>
				</Pane>
			</Short>
		</Column>
	);
}

// Every head class set draws the head in the scene's state: at rest the lines a pair
// apart, the first fact a status that moves; loading the head painted, each
// part and fact a selection still to land, and a paint class set the loaded head
// beside the painted one. A `STATUS_DOT.tone` class set stands on that state. A
// third head carries a fact in words that opens beside one that goes to a
// route, the outlined pills that act, and a status that brings no word of its
// own, a state pill all the same, before the plain facts on their grey.
function Heads(scene: ShowcaseScene) {
	const [matrixGroup, , value] = scene.classSet.name.split(".");
	const state =
		(matrixGroup === "STATUS_DOT" && TONES.find((tone) => tone === value)) ||
		"active";
	if (scene.state === "loading") return <HeadWaiting />;
	if (isPaint(scene))
		return scene.state === "rest" ? (
			<>
				<Head facts={[moving("active"), ...REST]} />
				<HeadWaiting />
				<HeadShift />
				<HeadKinds />
			</>
		) : undefined;
	return (
		<>
			<Head facts={[moving("attention"), ...REST]} />
			<Head facts={[moving(state), ...REST]} />
			<Head
				facts={[
					{ label: "Outside content", onOpen: act },
					{ label: "Open the run", href: "/runs/42" },
					{ tone: "done" },
					...REST,
				]}
			/>
			<RecordPage />
			<HeadEdges />
			{PICTURES.map((src) => (
				<Head
					key={typeof src === "string" ? src.slice(0, 12) : "waiting"}
					facts={[moving("active"), ...REST]}
					image={src}
				/>
			))}
		</>
	);
}

// A record long enough to scroll, in a body of its own: on touch the bar's name
// waits until the head's has scrolled up under the bar. `scrolled` scrolls the
// body once its head's name is just under the bar, so the pair draws the bar
// before and after; the bar's name keeps its box in both, only its ink moves.
function Scrolling(props: { scrolled: boolean }) {
	const scene = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (!props.scrolled) return;
		// The body is the Pane's one box that scrolls; the head's name sits in it.
		const body = [...(scene.current?.querySelectorAll("div") ?? [])].find(
			(one) => one.scrollHeight > one.clientHeight,
		);
		const name = body?.querySelector("h1, h2");
		if (!body || !name) return;
		body.scrollTop +=
			name.getBoundingClientRect().bottom - body.getBoundingClientRect().top;
	}, [props.scrolled]);
	return (
		<div ref={scene} className="contents">
			<Short place={WITHIN}>
				<Pane
					title={NAME}
					record={{
						overline: OVERLINE,
						facts: [moving("active"), ...REST],
					}}
				>
					<Section title="Stages">
						<StandInRows />
					</Section>
					<Section title="Runs">
						<StandInRows />
					</Section>
				</Pane>
			</Short>
		</div>
	);
}

// A Pane over a read that landed: its title from the data, its body a Section
// holding a selection of the same read, whose count is the rows'.
function Ready({ reads }: { reads: Reads }) {
	const { ready } = reads;
	return (
		<Short place="Deploys">
			<Pane read={ready} acts={ACTIONS} more={MORE}>
				<Section title="Recent" read={ready.at((rows) => rows)}>
					<StandInList />
				</Section>
			</Pane>
		</Short>
	);
}

// A Pane holding a Canvas: it fills the Pane, whose content is not held to the
// reading width.
function Wide() {
	return (
		<Tall>
			<Panes title="Workflow">
				<Pane fill>
					<Canvas
						label="Steps"
						nodes={WORKFLOW.nodes}
						edges={WORKFLOW.edges}
						groups={WORKFLOW.groups}
					/>
				</Pane>
			</Panes>
		</Tall>
	);
}

// A Pane holding a Thread: the Thread fills the Pane, its log scrolling, its
// own foot a sections gap under the log.
function Conversation() {
	const [value, setValue] = useState("");
	return (
		<Tall>
			<Panes title="Chats">
				<Pane>
					<StandInList />
				</Pane>
				<Pane fill title="Why did the last deploy of api fail?" record={{}}>
					<Thread
						items={TURNS}
						message={TURN}
						composer={{
							value,
							onChange: setValue,
							placeholder: "Reply",
							onSend: () => setValue(""),
						}}
					/>
				</Pane>
			</Panes>
		</Tall>
	);
}

const NEW_PROJECT = { label: "New project", onAct: act };
const PROJECTS = "A project holds the deploys, domains and logs of one app.";

// A page as tall as the viewport, so an empty Pane's state alone in its body
// centres in what the body leaves.
function Empty(props: { read: Reads["empty"] }) {
	return (
		<div className="flex flex-col h-dvh">
			<Panes title="Projects">
				<Pane
					read={props.read}
					empty={{ sentence: PROJECTS, act: NEW_PROJECT }}
				/>
			</Panes>
		</div>
	);
}

// A scene that logs an error where a heading stands empty: docs/architecture/ui-core/layout.md, "Headings".
const SETTLE = 30;
function judgeHeadings(host: HTMLElement) {
	for (const heading of host.querySelectorAll("h1, h2, h3, h4, h5, h6"))
		if (
			(heading.textContent ?? "").trim() === "" &&
			!heading.getAttribute("aria-label")
		)
			console.error("an empty heading stands in the page");
}

// A read that answers nothing: the page says so with the Pane's own sentence
// and act, or with the generic sentence. A record's Pane over a read that
// answers nothing keeps its head, the name whole and wrapping at 320 (a long
// hyphenated one), the empty shape under it; a name that landed empty draws no
// heading, the bar keeping the place and the empty shape saying what the page is.
function Emptied(props: {
	first: Reads;
	second: Reads;
	third: Reads;
	fourth: Reads;
}) {
	return (
		<>
			<Column>
				<Empty read={props.first.empty} />
			</Column>
			<Column>
				<Short place="Deploys">
					<Pane read={props.second.empty} />
				</Short>
			</Column>
			<Column>
				<Short place="Settings">
					<Pane
						title="a-repository-with-a-name-longer-than-the-bar"
						record={{}}
						read={props.third.empty}
						empty={{ sentence: "This repo has no pages yet." }}
					/>
				</Short>
			</Column>
			<Column>
				<Judged settle={SETTLE} judge={judgeHeadings} className="min-w-0">
					<Short place="Settings">
						<Pane
							title=""
							record={{}}
							read={props.fourth.empty}
							empty={{ sentence: "This mapping has nothing in it yet." }}
						/>
					</Short>
				</Judged>
			</Column>
		</>
	);
}

// A Pane whose foot is the ask field, and the same Pane with a task docked in
// its place.
function Tasked() {
	const [value, setValue] = useState("");
	return (
		<Panes title="Assistant">
			<Pane
				foot={<Composer value={value} onChange={setValue} onSend={act} />}
				sheet={{
					open: true,
					onClose: act,
					title: "Question 1 of 1",
					submit: { label: "Send", onAct: act },
					children: <Text>Who hears about it?</Text>,
				}}
			/>
		</Panes>
	);
}

// The class set picks the form; the loading state draws a Pane over a read that
// waits, the error state one over a read that fails and one over a read that
// answers not found, and the empty state draws a Pane over a read that answers
// nothing, with its own sentence and act and with the generic one. The busy,
// stale and paused states draw a Pane over a read that holds rows, on the title
// class set. A head class set draws a record's Pane and a missing-form class set the page of
// a read that answers not found. The title class set draws the Pane's shapes in a Panes:
// one, its context pick in three forms, two (the place's Pane, then a record's),
// one holding a Canvas and one holding a Thread. The heading class set draws an
// assistant's Pane, its ask field docked at its `foot` and its task's sheet
// open, since the foot draws no matrix class set of its own, and a record's Pane
// before and after its head's name has scrolled up under the bar.
export function drawPane(scene: ShowcaseScene) {
	const classSet = scene.classSet.name;
	const reads = readsAt(scene.id);
	if (
		HEAD_CLASS_SETS.test(classSet) &&
		(scene.state === "loading" || scene.state === "rest")
	)
		return Heads(scene);
	if (scene.state === "rest" && MISSING_CLASS_SETS.test(classSet))
		return <Failed reads={reads} />;
	if (scene.state === "loading")
		return (
			<Column>
				<Waiting reads={reads} />
			</Column>
		);
	if (isHeld(scene.state))
		return classSet === "TEXT.role.title" ? (
			<Column>
				<Held reads={reads} state={scene.state} />
			</Column>
		) : undefined;
	if (scene.state === "error") return <Failed reads={reads} />;
	if (scene.state === "empty")
		return (
			<Emptied
				first={reads}
				second={readsAt(`${scene.id}/2`)}
				third={readsAt(`${scene.id}/3`)}
				fourth={readsAt(`${scene.id}/4`)}
			/>
		);
	if (classSet === "TEXT.role.title")
		return (
			<>
				<Column>
					<One />
				</Column>
				<Column>
					<Context />
				</Column>
				<Column>
					<Context form="preview" />
				</Column>
				<Column>
					<Context form="long" />
				</Column>
				<Column>
					<Context form="failed" />
				</Column>
				<Column>
					<Ready reads={reads} />
				</Column>
				<Column>
					<Two />
				</Column>
				<Column>
					<Trailed record />
				</Column>
				<Column>
					<Trailed />
				</Column>
				<Column>
					<Facted />
				</Column>

				<Column>
					<Wide />
				</Column>
				<Column>
					<Conversation />
				</Column>
			</>
		);
	if (classSet === "TEXT.role.heading")
		return (
			<>
				<Column>
					<Tasked />
				</Column>
				<Column>
					<Scrolling scrolled={false} />
				</Column>
				<Column>
					<Scrolling scrolled />
				</Column>
			</>
		);
	return undefined;
}
