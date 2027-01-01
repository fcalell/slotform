import {
	createReorder,
	definePrimitive,
	isComposing,
	matchesShortcut,
	type ReorderDraft,
} from "@ui-sdk/core";
import { createParts, usePart, usePrimitive } from "@ui-sdk/react/primitive";
import { type ReactNode, use, useRef, useSyncExternalStore } from "react";
import { useHeld } from "../../lib/act.ts";
import { useGlide } from "../../lib/glide.ts";
import { UiLocale } from "../../lib/locale.ts";
import { Icon } from "../icon/index.tsx";

interface Options {
	ids: readonly string[];
	nameOf: (id: string) => string;
	save: (ids: readonly string[]) => void;
}

const ordering = definePrimitive({
	name: "order",
	options: { ids: "list", nameOf: "callback", save: "callback" },
	state: ({
		ids,
	}: Options): { ids: readonly string[]; draft: ReorderDraft | null } => ({
		ids,
		draft: null,
	}),
	sync: ({ ids }) => ({ ids }),
	api: (context) =>
		createReorder(context, {
			key: "ids",
			slot: "row",
			draft: "draft",
			label: (id) => context.options().nameOf(id),
			set: (order) => {
				context.options().save(order);
				return true;
			},
		}),
	slots: (slot) => ({
		root: slot({}),
		row: slot<{ value: string }>({
			props: { value: "string" },
			bind: (el, part) => part.api.bind(el, part),
		}),
	}),
});

const { Row } = createParts(ordering, { row: "li" });

const STEPS: Record<string, (at: number, last: number) => number> = {
	ArrowUp: (at) => Math.max(0, at - 1),
	ArrowDown: (at, last) => Math.min(last, at + 1),
	Home: () => 0,
	End: (_, last) => last,
};

/** Rows that the person puts in order, by their handle or with the arrow keys on it. */
export function Order({
	label,
	ids,
	nameOf,
	plain = false,
	onOrder,
	children,
}: {
	label: string;
	ids: readonly string[];
	nameOf: (id: string) => string;
	/** The rows carry no number, for an order that only says what stands first. */
	plain?: boolean;
	/** Hears the new order and the order it changed. The rows go back if the returned promise fails. */
	onOrder: (ids: readonly string[], previous: readonly string[]) => unknown;
	children: (id: string) => ReactNode;
}) {
	const { labels } = use(UiLocale);
	const [now, hold] = useHeld(ids);
	const list = useRef<HTMLOListElement>(null);
	const handle = usePrimitive(ordering, {
		ids: now,
		nameOf,
		save: (order) => hold(order, () => onOrder(order, now)),
	});
	const { api, instance } = handle;
	const read = () => instance.get().draft;
	const draft = useSyncExternalStore(instance.subscribe, read, read);
	const held = draft?.keys[0];
	const rows = held !== undefined && draft ? draft.order : now;
	useGlide(list, held === undefined ? undefined : rows.indexOf(held));
	return usePart(
		handle,
		"root",
		{},
		{
			ref: list,
			"aria-label": label,
			className: "relative -mx-3 grid",
			children: rows.map((id, index) => (
				<Row
					value={id}
					key={id}
					className={`flex items-center gap-2 rounded-xl pr-3 pl-1 ${held === id ? "relative z-10 bg-page shadow-(--overlay) transition-shadow" : "transition-[transform,box-shadow] motion-reduce:transition-none"}`}
				>
					<button
						type="button"
						aria-label={labels.move(nameOf(id), index + 1, rows.length)}
						onPointerDown={(event) => api.pointerdown(event.nativeEvent, id)}
						onKeyDown={(event) => {
							const to = STEPS[event.key]?.(index, rows.length - 1);
							if (
								to === undefined ||
								held !== undefined ||
								event.defaultPrevented ||
								isComposing(event) ||
								!matchesShortcut(event.nativeEvent, event.key)
							)
								return;
							event.preventDefault();
							api.move(id, to);
						}}
						className="reach relative flex h-11 w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-ink-3 hover:text-ink active:cursor-grabbing @min-[900px]/app:h-10"
					>
						<Icon name="GripVertical" />
					</button>
					{!plain && (
						<span className="w-4 shrink-0 text-ink-3 text-small tabular-nums">
							{index + 1}
						</span>
					)}
					<div className="min-w-0 flex-1">{children(id)}</div>
				</Row>
			)),
		},
		"ol",
	);
}
