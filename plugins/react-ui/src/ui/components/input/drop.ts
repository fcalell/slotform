import type { ChangeEvent, DragEvent } from "react";

export function chosenFiles(event: ChangeEvent<HTMLInputElement>): File[] {
	const files = Array.from(event.currentTarget.files ?? []);
	event.currentTarget.value = "";
	return files;
}

export function fileDrop(
	setOver: (over: boolean) => void,
	take: ((files: FileList) => void) | undefined,
) {
	return {
		onDragOver: (event: DragEvent<HTMLElement>) => {
			if (!event.dataTransfer.types.includes("Files")) return;
			event.preventDefault();
			if (take) setOver(true);
		},
		onDragLeave: (event: DragEvent<HTMLElement>) => {
			const next = event.relatedTarget;
			if (next instanceof Node && event.currentTarget.contains(next)) return;
			setOver(false);
		},
		onDrop: (event: DragEvent<HTMLElement>) => {
			event.preventDefault();
			setOver(false);
			take?.(event.dataTransfer.files);
		},
	};
}
