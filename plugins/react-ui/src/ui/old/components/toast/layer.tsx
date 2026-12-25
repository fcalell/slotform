import { Toast as Control } from "@base-ui/react/toast";
import { type ToastData, ToastEntry } from "../../../lib/toast.ts";

const ANCHOR = "relative w-toast max-w-full";

import { Toast } from "./index.tsx";

/** The queued toasts, oldest first, each drawn as a `Toast`. Outside the package's exports: the toasts' layer (the Shell's) stands them inside Base UI's viewport. */
export function ToastList() {
	const { toasts } = Control.useToastManager<ToastData>();
	return (
		<div className={ANCHOR}>
			{toasts.toReversed().map((entry) => (
				<ToastEntry key={entry.id} value={entry}>
					<Toast
						sentence={entry.data?.sentence ?? ""}
						subject={entry.data?.subject}
						tone={entry.data?.tone}
						act={entry.data?.act}
					/>
				</ToastEntry>
			))}
		</div>
	);
}
