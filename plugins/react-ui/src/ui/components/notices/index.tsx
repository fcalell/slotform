import type { LinkAct } from "@slotform/ui-core/descriptors";
import { useOffer } from "@slotform/ui-core/react/acts";
import { TOAST_MS, type Tone } from "@slotform/ui-core/tokens";
import {
	type AnnouncePriority,
	animateOut,
	announce,
	bindDrag,
	createFocusRecovery,
	dragThreshold,
	isComposing,
} from "@ui-sdk/core";
import { registerShortcut } from "@ui-sdk/core/shortcuts";
import {
	use,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import type { Act } from "../../lib/act.ts";
import { UiLocale } from "../../lib/locale.ts";
import {
	close,
	type Entry,
	notices,
	present,
	remove,
} from "../../lib/notices.ts";
import { ButtonIcon, ButtonText } from "../button/index.tsx";
import { Press, textButton } from "../button/press.tsx";
import { Icon } from "../icon/index.tsx";
import { Stone } from "../stone/index.tsx";

function Sign({ kind }: { kind: Tone }) {
	if (kind === "failed") return <Icon name="TriangleAlert" tone="failed" />;
	if (kind === "done") return <Icon name="Check" tone="done" line="strong" />;
	if (kind === "attention") return <Stone />;
	return <Icon name="Info" />;
}

function One({
	entry,
	paused,
	recover,
}: {
	entry: Entry;
	paused: boolean;
	recover: ReturnType<typeof createFocusRecovery<undefined>>;
}) {
	const { labels } = use(UiLocale);
	const { data, leaving } = entry;
	const { sentence, subject, act, tone = "done", stays } = data;
	const { given } = useOffer<Act | LinkAct>(act);
	const [hovered, setHovered] = useState(false);
	const [focused, setFocused] = useState(false);
	const remaining = useRef(TOAST_MS);
	const held = paused || hovered || focused || stays || tone === "failed";
	const leave = () => close(entry);
	useLayoutEffect(() => present(data), [data]);
	const bind = useCallback(
		(el: HTMLLIElement | null) => {
			if (!el) return;
			if (entry.leaving) return animateOut(el, () => remove(entry));
			const unbind = recover.bind(el, {
				key: String(entry.key),
				props: undefined,
			});
			const onKey = (event: KeyboardEvent) => {
				if (
					event.key !== "Escape" ||
					isComposing(event) ||
					event.defaultPrevented
				)
					return;
				event.preventDefault();
				event.stopPropagation();
				close(entry);
			};
			let stop: (() => void) | undefined;
			const swipe = (down: PointerEvent) => {
				if (
					!down.isPrimary ||
					down.button !== 0 ||
					(down.target instanceof Element && down.target.closest("button,a"))
				)
					return;
				stop?.();
				stop = bindDrag(el, down, {
					threshold: dragThreshold,
					cancelOnEscape: true,
					onStart: (event) =>
						event.clientX - down.clientX >
						Math.abs(event.clientY - down.clientY),
					onMove: ({ x }) => {
						el.style.translate = `${Math.max(0, x - down.clientX)}px`;
					},
					onEnd: (event, canceled) => {
						el.style.removeProperty("translate");
						if (!canceled && event.clientX - down.clientX >= 40) close(entry);
					},
				});
			};
			el.addEventListener("pointerdown", swipe);
			el.addEventListener("keydown", onKey);
			return () => {
				unbind();
				stop?.();
				el.removeEventListener("pointerdown", swipe);
				el.removeEventListener("keydown", onKey);
			};
		},
		[entry, recover],
	);
	useEffect(() => {
		if (held || entry.leaving) return;
		const start = performance.now();
		const timer = setTimeout(() => close(entry), remaining.current);
		return () => {
			clearTimeout(timer);
			remaining.current -= performance.now() - start;
		};
	}, [entry, held]);
	return (
		<li
			ref={bind}
			inert={leaving}
			onPointerEnter={() => setHovered(true)}
			onPointerLeave={() => setHovered(false)}
			onFocus={() => setFocused(true)}
			onBlur={(event) =>
				setFocused(event.currentTarget.contains(event.relatedTarget))
			}
			className="enter flex touch-pan-y items-center gap-3 rounded-2xl bg-page py-1.5 pr-1.5 pl-4 text-body text-ink shadow-(--overlay)"
		>
			<span className="relative top-px flex h-6 w-4.5 shrink-0 items-center justify-center text-ink-2">
				<Sign kind={tone} />
			</span>
			<span className="wrap-anywhere min-w-0 flex-1 text-pretty py-1.5">
				{subject && <span className="font-semibold">{subject} </span>}
				{sentence}
			</span>
			{given && (
				<span className="mr-3">
					<Press act={given} beforePress={leave} {...textButton(given)} />
				</span>
			)}
			<ButtonIcon icon="X" label={labels.dismiss} onAct={leave} />
		</li>
	);
}

const announced = new WeakSet<Entry>();

function newest(box: HTMLUListElement) {
	return box.querySelector<HTMLElement>(
		":scope > li:last-child:not([inert]) :is(button,a)",
	);
}

/** What `toast()` says, one at a time and the others counted. One that failed comes first and stays until it is dismissed. */
export function Notices() {
	const { labels } = use(UiLocale);
	const all = useSyncExternalStore(notices.subscribe, notices.get, notices.get);
	const [open, setOpen] = useState(false);
	const [blocked, setBlocked] = useState(false);
	const [away, setAway] = useState(false);
	const box = useRef<HTMLUListElement>(null);
	const before = useRef<HTMLElement>(null);
	const [recover] = useState(() =>
		createFocusRecovery<undefined>({
			fallback: () => {
				const list = box.current;
				if (!list || list.closest("[inert]")) return;
				return newest(list) ?? before.current;
			},
		}),
	);
	const standing = all.filter((one) => !one.leaving);
	const ranked = [
		...standing.filter((one) => one.data.tone !== "failed"),
		...standing.filter((one) => one.data.tone === "failed"),
	];
	const more = ranked.length - 1;
	const visible = open ? ranked : ranked.slice(-1);
	const count = visible.length;
	const shown = [...all.filter((one) => one.leaving), ...visible];
	useLayoutEffect(() => {
		if (count > 1) box.current?.scrollTo({ top: box.current.scrollHeight });
	}, [count]);
	const bind = useCallback((el: HTMLUListElement | null) => {
		box.current = el;
		if (!el) return;
		const obstacle = () => setBlocked(!!el.closest("[inert]"));
		const observer = new MutationObserver(obstacle);
		for (let node: HTMLElement | null = el; node; node = node.parentElement) {
			observer.observe(node, { attributeFilter: ["inert"] });
		}
		obstacle();
		const attention = () => setAway(!document.hasFocus() || document.hidden);
		attention();
		window.addEventListener("blur", attention);
		window.addEventListener("focus", attention);
		document.addEventListener("visibilitychange", attention);
		const target = () =>
			el.contains(document.activeElement) ? before.current : newest(el);
		const stop = registerShortcut("F6", () => target()?.focus(), {
			layer: el,
			allowInInput: true,
			when: () => !el.closest("[inert]") && !!target()?.isConnected,
		});
		return () => {
			box.current = null;
			observer.disconnect();
			window.removeEventListener("blur", attention);
			window.removeEventListener("focus", attention);
			document.removeEventListener("visibilitychange", attention);
			stop();
		};
	}, []);
	useEffect(() => {
		if (blocked || box.current?.closest("[inert]")) return;
		const messages: Record<AnnouncePriority, string[]> = {
			polite: [],
			assertive: [],
		};
		for (const one of visible) {
			if (announced.has(one)) continue;
			announced.add(one);
			const { subject, sentence, tone } = one.data;
			messages[tone === "failed" ? "assertive" : "polite"].push(
				subject ? `${subject} ${sentence}` : sentence,
			);
		}
		for (const priority of ["polite", "assertive"] as const) {
			if (messages[priority].length)
				announce(messages[priority].join(" "), { priority });
		}
	}, [visible, blocked]);
	return (
		<ul
			ref={bind}
			aria-label={labels.notifications}
			aria-keyshortcuts="F6"
			onFocus={(event) => {
				const from = event.relatedTarget;
				if (from instanceof HTMLElement && !event.currentTarget.contains(from))
					before.current = from;
			}}
			className="pointer-events-none absolute inset-x-0 bottom-13 z-30 grid max-h-[calc(100%-5.75rem)] grid-cols-1 gap-2 overflow-y-auto px-3 pt-5 pb-9 *:pointer-events-auto @min-[900px]/app:inset-x-auto @min-[900px]/app:right-0 @min-[900px]/app:w-120 @min-[900px]/app:pr-7 @min-[900px]/app:pl-9"
		>
			{more > 0 && (
				<li
					ref={(el) =>
						el ? recover.bind(el, { key: "more", props: undefined }) : undefined
					}
					className="flex h-9 items-center justify-self-end rounded-full bg-page px-4 shadow-(--overlay)"
				>
					<ButtonText
						first
						label={open ? labels.showLess : labels.moreCount(more)}
						onAct={() => setOpen(!open)}
					/>
				</li>
			)}
			{shown.map((one) => (
				<One
					key={one.key}
					entry={one}
					paused={blocked || away}
					recover={recover}
				/>
			))}
		</ul>
	);
}
