import type { PickedFile } from "@slotform/ui-core/descriptors";
import type { FileInputOptions } from "@ui-sdk/react/file-input";
import { attachedFrom } from "./picked.ts";

export function takeFiles(
	take: (files: PickedFile[]) => void,
): FileInputOptions["onValueChange"] {
	return (_, details) => {
		details.cancel();
		if (details.added.length) take(details.added.map(attachedFrom));
	};
}
