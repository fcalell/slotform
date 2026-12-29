import {
	createListbox,
	createSelection,
	definePrimitive,
	isComposing,
	userLocale,
} from "@ui-sdk/core";
import { matchRanges } from "@ui-sdk/core/text-match";
import { createParts } from "@ui-sdk/react/primitive";
import { Icon, leadingOf } from "../components/icon/index.tsx";
import type { PickGroup, PickOption } from "../components/pick/index.tsx";
import { Slot } from "../components/row/body.tsx";

export function ranked(groups: readonly PickGroup[], find: string) {
	const wanted = find.trim().normalize();
	const locale = userLocale();
	const spelling = wanted.toLocaleLowerCase(locale);
	const scoreOf = ({ title, line = "" }: PickOption, group = "") => {
		if (!wanted) return 1;
		const name = title.normalize();
		if (name.toLocaleLowerCase(locale) === spelling) return 4;
		const [match] = matchRanges(name, wanted, "contains");
		if (match) return match.start === 0 ? 3 : 2;
		if (wanted.length < 3) return 0;
		const detail = `${line} ${group}`.normalize();
		return matchRanges(detail, wanted, "contains").length ? 1 : 0;
	};
	return groups
		.map(({ title, options }) => ({
			title,
			ranked: options
				.map((one) => ({ one, score: scoreOf(one, title) }))
				.filter(({ score }) => score > 0)
				.sort((a, b) => b.score - a.score),
		}))
		.filter(({ ranked }) => ranked.length > 0)
		.sort((a, b) => (b.ranked[0]?.score ?? 0) - (a.ranked[0]?.score ?? 0))
		.map(({ title, ranked }) => ({
			title,
			options: ranked.map(({ one }) => one),
		}));
}

export function choiceKey(event: KeyboardEvent) {
	if (event.defaultPrevented || isComposing(event)) return false;
	return (
		event.key.length === 1 ||
		!(event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
	);
}

interface Options {
	rows: readonly PickOption[];
	chosen: readonly string[];
	pending?: ReadonlySet<string>;
	many?: boolean;
	search?: boolean;
	query?: string;
	initial?: string;
	onPick: (key: string) => void;
}

const choices = definePrimitive({
	name: "choices",
	options: {
		rows: "list",
		chosen: "list",
		pending: "value",
		many: "boolean",
		search: "boolean",
		query: "string",
		initial: "string",
		onPick: "callback",
	},
	state: ({ rows, chosen, pending, initial }: Options) => ({
		chosen,
		pending,
		highlighted:
			rows.find((one) => one.id === initial)?.id ?? rows[0]?.id ?? null,
	}),
	sync: ({ chosen, pending }) => ({ chosen, pending }),
	api(context) {
		const { options, store } = context;
		const list = createListbox(context, {
			key: "highlighted",
			focus: options().search ? "virtual" : "real",
		});
		let query = options().query;
		context.onOptions((next) => {
			const active = store.get().highlighted;
			if (next.query !== query || !next.rows.some((one) => one.id === active)) {
				query = next.query;
				store.set({ highlighted: next.rows[0]?.id ?? null });
			}
		});
		const selection = createSelection(context, {
			key: "chosen",
			order: () => options().rows.map((one) => one.id),
			multiple: () => options().many ?? false,
			selectable: (key) =>
				!options().pending?.has(key) &&
				options().rows.some((one) => one.id === key && !one.locked),
			set(next) {
				const before = options().chosen;
				const changed =
					next.find((id) => !before.includes(id)) ??
					before.find((id) => !next.includes(id));
				if (changed === undefined) return false;
				options().onPick(changed);
				return true;
			},
		});
		const pick = (key: string, event?: Event) =>
			selection.toggle(key, { reason: "activate", event });
		return {
			list,
			pick,
			options,
			move(event: KeyboardEvent) {
				if (!choiceKey(event)) return;
				if (options().search && event.key === "Enter") {
					const id = store.get().highlighted;
					if (id !== null) {
						event.preventDefault();
						pick(id, event);
					}
				} else list.keydown(event);
			},
		};
	},
	slots: (slot) => ({
		input: slot({
			attrs: (state, { id, api }) => ({
				"aria-expanded": "true",
				"aria-controls": id,
				"aria-activedescendant": api.list.activeId(state),
			}),
			on: { keydown: (event, { api }) => api.move(event) },
		}),
		list: slot({
			attrs: (_, { id }) => ({ id }),
			on: { keydown: (event, { api }) => api.move(event) },
		}),
		option: slot<{ value: string; label: string; locked?: boolean }>({
			props: { value: "key", label: "string", locked: "boolean" },
			attrs: (state, item) => {
				const busy = state.pending?.has(item.key);
				return {
					...item.api.list.attrs(state, item),
					tabindex:
						!item.api.options().search && state.highlighted === item.key
							? "0"
							: "-1",
					"aria-disabled": item.props.locked || busy ? "true" : undefined,
					"aria-busy": busy ? "true" : undefined,
					"aria-selected": String(state.chosen.includes(item.key)),
				};
			},
			bind: (el, part) => part.api.list.bind(el, part),
			press: ({ api, key }, event) => api.pick(key, event),
			on: {
				pointerdown: (event, { api }) => {
					if (api.options().search) event.preventDefault();
				},
			},
		}),
	}),
});
export const Choices = createParts(choices, {
	input: "input",
	list: "div",
	option: "button",
});

export const OPTION =
	"flex min-h-11 w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left text-body transition-colors hover:bg-surface data-highlighted:bg-surface @min-[900px]/app:min-h-9 @min-[900px]/app:py-1.5";

export function Option({ one, on = false }: { one: PickOption; on?: boolean }) {
	return (
		<>
			{one.icon && <Slot>{leadingOf(one.icon)}</Slot>}
			<span className="min-w-0 flex-1">
				<span className="flex items-center gap-2">
					<span className={`truncate text-ink ${on ? "font-semibold" : ""}`}>
						{one.title}
					</span>
					{one.tag}
				</span>
				{one.line && (
					<span
						className={`block text-ink-2 text-small ${one.locked ? "text-pretty" : "truncate"}`}
					>
						{one.line}
					</span>
				)}
			</span>
			{one.fact && (
				<span className="relative top-px flex h-6 shrink-0 items-center text-ink-2 text-small">
					{one.fact}
				</span>
			)}
			<span className="flex h-6 w-4.5 shrink-0 items-center">
				{one.locked ? (
					<span className="text-ink-3">
						<Icon name="Lock" size="small" />
					</span>
				) : (
					on && <Icon name="Check" tone="ink" line="strong" />
				)}
			</span>
		</>
	);
}

export function OptionList({
	label,
	groups,
	chosen,
	many,
	query,
	own,
}: {
	label: string;
	groups: readonly PickGroup[];
	chosen: readonly string[];
	many?: boolean;
	query?: string;
	own?: PickOption;
}) {
	return (
		<Choices.List role="listbox" aria-label={label} aria-multiselectable={many}>
			{groups.map(({ title, options }) => (
				<div key={title ?? ""} className="not-first:mt-2">
					{title && (
						<p className="px-3 pt-1 pb-0.5 text-ink-3 text-small">{title}</p>
					)}
					{options.map((one) => {
						const on = chosen.includes(one.id);
						return (
							<Choices.Option
								key={one.id}
								value={one.id}
								label={one.title}
								locked={one.locked}
								type="button"
								role="option"
								className={
									on && !query
										? `${OPTION} data-highlighted:not-hover:bg-transparent`
										: OPTION
								}
							>
								<Option one={one} on={on} />
							</Choices.Option>
						);
					})}
				</div>
			))}
			{own && (
				<Choices.Option
					value={own.id}
					label={own.title}
					type="button"
					role="option"
					className={`${OPTION} text-ink`}
				>
					<span className="min-w-0 flex-1 truncate">{own.title}</span>
				</Choices.Option>
			)}
		</Choices.List>
	);
}
