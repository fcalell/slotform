import { useMemo } from "react";
import { columnsKey, type Hideable, visibleColumns } from "./column-choice.ts";
import { useChoices } from "./saved.ts";

export function useColumns<C extends Hideable>(
	columns: readonly C[],
	label: string | undefined,
): {
	shown: readonly C[];
	toggle: (key: string, on: boolean) => void;
} {
	const names = useMemo(() => columns.map(({ key }) => key), [columns]);
	const { chosen, choose } = useChoices(columnsKey(columns, label), names);
	const shown = useMemo(
		() => visibleColumns(columns, chosen),
		[columns, chosen],
	);
	return { shown, toggle: choose };
}
