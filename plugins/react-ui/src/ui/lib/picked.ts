import type { PickedFile } from "@slotform/ui-core/descriptors";

export function pickedFrom(file: File): PickedFile {
	return {
		name: file.name,
		size: file.size,
		type: file.type,
		blob: () => Promise.resolve(file),
	};
}

export function attachedFrom(file: File): PickedFile {
	return {
		...pickedFrom(file),
		...(file.type.startsWith("image/") && { src: URL.createObjectURL(file) }),
	};
}
