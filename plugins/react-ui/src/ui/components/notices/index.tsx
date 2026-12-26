import { Toast } from "@base-ui/react/toast";
import type { LinkAct } from "@slotform/ui-core/descriptors";
import { useOffer } from "@slotform/ui-core/react/acts";
import { TOAST_MS } from "@slotform/ui-core/tokens";
import { useState } from "react";
import type { Act } from "../../lib/act.ts";
import { type ToastData, toasts } from "../../lib/toast.ts";
import { IconButton, TextButton } from "../button/index.tsx";
import { Icon } from "../icon/index.tsx";

const kindOf = ({ data }: Toast.Root.ToastObject<ToastData>) =>
	data?.tone === "failed" ? "failed" : (data?.tone ?? "done");

function Sign({ kind }: { kind: ReturnType<typeof kindOf> }) {
	if (kind === "failed") return <Icon name="TriangleAlert" tone="failed" />;
	if (kind === "done") return <Icon name="Check" tone="done" line="strong" />;
	return <Icon name="Info" />;
}

function One({ toast }: { toast: Toast.Root.ToastObject<ToastData> }) {
	const { close } = Toast.useToastManager<ToastData>();
	const kind = kindOf(toast);
	const { sentence, subject, act } = toast.data ?? { sentence: "" };
	const { given } = useOffer<Act | LinkAct>(act);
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
			{given && (
				<span className="mr-3">
					<TextButton {...given} />
				</span>
			)}
			<IconButton
				icon="X"
				label="Dismiss"
				onAct={() => {
					close(toast.id);
				}}
			/>
		</Toast.Root>
	);
}

function List() {
	const { toasts: all } = Toast.useToastManager<ToastData>();
	const [open, setOpen] = useState(false);
	const standing = all.filter(
		({ transitionStatus }) => transitionStatus !== "ending",
	);
	const ranked = [
		...standing.filter((one) => kindOf(one) !== "failed"),
		...standing.filter((one) => kindOf(one) === "failed"),
	];
	const more = ranked.length - 1;
	return (
		<Toast.Viewport
			render={<ul />}
			className="absolute inset-x-3 bottom-22 z-30 grid grid-cols-1 gap-2 @min-[900px]/app:inset-x-auto @min-[900px]/app:right-7 @min-[900px]/app:w-104"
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
