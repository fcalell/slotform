import { useQuery, useRefresh } from "@slotform/query/tanstack-query";
import {
	Loading,
	RowFailed,
	RowsLoading,
} from "@slotform/react-ui/components/loading";
import type { Selection } from "@slotform/ui-core/read";
import type { ReactNode } from "react";

export function Read<T>({
	of,
	what,
	children,
}: {
	of: Selection<T>;
	what: string;
	children: (value: T) => ReactNode;
}) {
	const { status, data } = useQuery(of);
	const refresh = useRefresh();
	if (data !== undefined) return children(data);
	if (status === "failed" || status === "missing")
		return (
			<RowFailed title={`${what} did not load`} onRetry={() => refresh(of)} />
		);
	return (
		<Loading>
			<RowsLoading rows={4} />
		</Loading>
	);
}
