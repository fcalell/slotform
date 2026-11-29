export function caretAtEnd(
	field: HTMLInputElement | HTMLTextAreaElement | null,
) {
	if (field?.selectionStart == null) return;
	field.setSelectionRange(field.value.length, field.value.length);
}
