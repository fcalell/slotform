import {
	type KeyboardEvent,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react";
import { Icon, leadingOf } from "../components/icon/index.tsx";
import type { PickGroup, PickOption } from "../components/pick/index.tsx";

function Slot({ children }: { children: ReactNode }) {
	return (
		<span className="relative top-px flex h-6 w-4.5 shrink-0 items-center justify-center text-ink-2">
			{children}
		</span>
	);
}

const SHOWN = 60;

const scoreOf = (
	{ title, line = "" }: PickOption,
	group: string,
	find: string,
) => {
	const name = title.toLowerCase();
	if (name.startsWith(find)) return 3;
	if (name.includes(find)) return 2;
	return find.length > 2 && `${line} ${group}`.toLowerCase().includes(find)
		? 1
		: 0;
};

export function useOptions({
	groups,
	find,
	onPick,
}: {
	groups: readonly PickGroup[];
	find: string;
	onPick: (id: string) => void;
}) {
	const [at, setAt] = useState(0);
	const wanted = find.trim().toLowerCase();
	const found = groups
		.map(({ title, options }) => ({
			title,
			ranked: options
				.map((one) => ({
					one,
					score: wanted ? scoreOf(one, title ?? "", wanted) : 1,
				}))
				.filter(({ score }) => score > 0)
				.sort((a, b) => b.score - a.score),
		}))
		.filter(({ ranked }) => ranked.length > 0)
		.sort((a, b) => (b.ranked[0]?.score ?? 0) - (a.ranked[0]?.score ?? 0))
		.map(({ title, ranked }) => ({
			title,
			options: ranked.map(({ one }) => one),
		}));
	const flat = found.flatMap(({ options }) => options).slice(0, SHOWN);
	const now = Math.min(at, Math.max(0, flat.length - 1));
	const onKey = (event: KeyboardEvent) => {
		if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			event.preventDefault();
			const by = event.key === "ArrowDown" ? 1 : -1;
			setAt((now + by + flat.length) % Math.max(1, flat.length));
			return true;
		}
		const one = flat[now];
		if (event.key !== "Enter" || !one) return false;
		event.preventDefault();
		if (!one.locked) onPick(one.id);
		return true;
	};
	return { found, flat, now, wanted, setAt, onKey };
}

export function OptionList({
	label,
	id: own,
	list: { found, flat, now, wanted },
	chosen,
	many,
	onPick,
}: {
	label: string;
	id?: string;
	list: ReturnType<typeof useOptions>;
	chosen: readonly string[];
	many?: boolean;
	onPick: (id: string) => void;
}) {
	const active = useRef<HTMLButtonElement>(null);
	const id = flat[now]?.id;
	useEffect(() => {
		if (id) active.current?.scrollIntoView({ block: "nearest" });
	}, [id]);
	const total = found.reduce((sum, { options }) => sum + options.length, 0);
	const shown = found
		.map(({ title, options }) => ({
			title,
			rows: options.filter((one) => flat.includes(one)),
		}))
		.filter(({ rows }) => rows.length > 0);
	return (
		<div id={own} role="listbox" aria-label={label} aria-multiselectable={many}>
			{shown.map(({ title, rows }) => (
				<div key={title ?? ""} className="not-first:mt-2">
					{title && (
						<p className="px-3 pt-1 pb-0.5 text-ink-3 text-small">{title}</p>
					)}
					{rows.map((one) => {
						const on = chosen.includes(one.id);
						const here = one.id === id;
						return (
							<button
								key={one.id}
								id={own && `${own}-${one.id}`}
								ref={here ? active : undefined}
								type="button"
								role="option"
								aria-selected={on}
								aria-disabled={one.locked}
								tabIndex={-1}
								onPointerDown={(event) => event.preventDefault()}
								onClick={() => !one.locked && onPick(one.id)}
								className={`flex min-h-11 w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left text-body transition-colors @min-[900px]/app:min-h-9 @min-[900px]/app:py-1.5 ${here && (wanted || !on) ? "bg-surface" : "hover:bg-surface"}`}
							>
								{one.icon && <Slot>{leadingOf(one.icon)}</Slot>}
								<span className="min-w-0 flex-1">
									<span className="flex items-center gap-2">
										<span
											className={`truncate text-ink ${on ? "font-semibold" : ""}`}
										>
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
							</button>
						);
					})}
				</div>
			))}
			{total > flat.length && (
				<p className="px-3 py-2 text-ink-3 text-small">
					{total - flat.length} more. Type to find them.
				</p>
			)}
		</div>
	);
}
