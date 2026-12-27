import { Toast } from "@base-ui/react/toast";
import type { LinkAct } from "@slotform/ui-core/descriptors";
import { useOffer } from "@slotform/ui-core/react/acts";
import { TOAST_MS } from "@slotform/ui-core/tokens";
import { useLayoutEffect, useRef, useState } from "react";
import type { Act } from "../../lib/act.ts";
import { type ToastData, toasts } from "../../lib/toast.ts";
import { IconButton, TextButton } from "../button/index.tsx";
import { Icon } from "../icon/index.tsx";
import { Stone } from "../stone/index.tsx";

const kindOf = ({ data }: Toast.Root.ToastObject<ToastData>) =>
	data?.tone === "failed" ? "failed" : (data?.tone ?? "done");

function Sign({ kind }: { kind: ReturnType<typeof kindOf> }) {
	if (kind === "failed") return <Icon name="TriangleAlert" tone="failed" />;
	if (kind === "done") return <Icon name="Check" tone="done" line="strong" />;
	if (kind === "attention") return <Stone />;
	return <Icon name="Info" />;
}

function leaving(act: Act | LinkAct, leave: () => void): Act | LinkAct {
	if ("href" in act || act.onAct === undefined) return act;
	const { onAct } = act;
	return {
		...act,
		onAct: () => {
			leave();
			return onAct();
		},
	};
}

function One({ toast }: { toast: Toast.Root.ToastObject<ToastData> }) {
	const { close } = Toast.useToastManager<ToastData>();
	const kind = kindOf(toast);
	const { sentence, subject, act } = toast.data ?? { sentence: "" };
	const { given } = useOffer<Act | LinkAct>(act);
	const leave = () => close(toast.id);
	const pressed = given && leaving(given, leave);
	return (
		<Toast.Root
			toast={toast}
			swipeDirection="right"
			render={<li />}
			className="enter flex items-center gap-3 rounded-2xl bg-page py-1.5 pr-1.5 pl-4 text-body text-ink shadow-(--overlay)"
		>
			<span className="relative top-px flex h-6 w-4.5 shrink-0 items-center justify-center text-ink-2">
				<Sign kind={kind} />
			</span>
			<Toast.Title
				render={<span />}
				className="wrap-anywhere min-w-0 flex-1 text-pretty py-1.5"
			>
				{subject && <span className="font-semibold">{subject} </span>}
				{sentence}
			</Toast.Title>
			{pressed && (
				<span className="mr-3">
					<TextButton {...pressed} />
				</span>
			)}
			<IconButton icon="X" label="Dismiss" onAct={leave} />
		</Toast.Root>
	);
}

function List() {
	const { toasts: all } = Toast.useToastManager<ToastData>();
	const [open, setOpen] = useState(false);
	const box = useRef<HTMLDivElement>(null);
	const leaves = ({ transitionStatus }: (typeof all)[number]) =>
		transitionStatus === "ending";
	const standing = all.filter((one) => !leaves(one)).toReversed();
	const ranked = [
		...standing.filter((one) => kindOf(one) !== "failed"),
		...standing.filter((one) => kindOf(one) === "failed"),
	];
	const more = ranked.length - 1;
	const count = open ? ranked.length : 1;
	useLayoutEffect(() => {
		if (count > 1) box.current?.scrollTo({ top: box.current.scrollHeight });
	}, [count]);
	return (
		<Toast.Viewport
			ref={box}
			render={<ul />}
			className="pointer-events-none absolute inset-x-0 bottom-13 z-30 grid max-h-[calc(100%-5.75rem)] grid-cols-1 gap-2 overflow-y-auto px-3 pt-5 pb-9 *:pointer-events-auto @min-[900px]/app:inset-x-auto @min-[900px]/app:right-0 @min-[900px]/app:w-120 @min-[900px]/app:pr-7 @min-[900px]/app:pl-9"
		>
			{more > 0 && (
				<li className="flex h-9 items-center justify-self-end rounded-full bg-page px-4 shadow-(--overlay)">
					<TextButton
						first
						label={open ? "Show less" : `${more} more`}
						onAct={() => setOpen(!open)}
					/>
				</li>
			)}
			{(open ? ranked : ranked.slice(-1)).map((one) => (
				<One key={one.id} toast={one} />
			))}
			{all.filter(leaves).map((one) => (
				<Toast.Root key={one.id} toast={one} render={<li hidden />} />
			))}
		</Toast.Viewport>
	);
}

/** What `toast()` says, one at a time and the others counted. One that failed comes first and stays until it is dismissed. */
export function Notices() {
	return (
		<Toast.Provider toastManager={toasts} timeout={TOAST_MS} limit={20}>
			<List />
		</Toast.Provider>
	);
}
