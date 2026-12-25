import { useMutation, useQuery } from "@slotform/query/tanstack-query";
import { ActionBar } from "@slotform/react-ui/components/old/action-bar";
import { Pane } from "@slotform/react-ui/components/old/pane";
import { Table } from "@slotform/react-ui/components/old/table";
import { Toolbar } from "@slotform/react-ui/components/old/toolbar";
import type { Picked, TableColumn } from "@slotform/ui-core/descriptors";
import { pickedCount, selectionOf } from "@slotform/ui-core/list-state";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import type { AppRouter } from "../../../../.slotform/worker";
import { api } from "../../lib/api.ts";

export const Route = createFileRoute("/_app/requests")({
	component: Requests,
});

type Request = AppRouter["requests"]["list"]["__output"]["data"][number];
type Filter = { q?: string | undefined };

const COLUMNS: TableColumn<Request>[] = [
	{
		key: "path",
		label: "Path",
		width: "1/4",
		sortable: true,
		cell: (request) => `${request.method} ${request.path}`,
	},
	{
		key: "state",
		label: "Outcome",
		kind: "status",
		width: "measure-short",
		cell: (request) => ({ tone: request.state }),
	},
	{
		key: "took",
		label: "Took (ms)",
		kind: "number",
		sortable: true,
		cell: (request) => request.took,
	},
	{
		key: "at",
		label: "Served",
		kind: "age",
		sortable: true,
		cell: (request) => request.at,
	},
	{
		key: "method",
		label: "Method",
		hidden: true,
		cell: (request) => request.method,
	},
	{
		key: "id",
		label: "Request",
		kind: "source",
		hidden: true,
		cell: (request) => request.id,
	},
];

const ROW = { id: (request: Request) => request.id };

function Requests() {
	const [q, setQ] = useState("");
	const [picked, setPicked] = useState<Picked<Filter>>({ ids: [] });
	const remove = useMutation(api.requests.remove.mutation());
	const query: Filter = q ? { q } : {};
	const requests = api.requests.list.query(query);
	const { data: removable } = useQuery(api.requests.removable.query(query));
	const count = pickedCount(picked);
	return (
		<Pane
			foot={
				<ActionBar
					chosen={{
						count,
						of: removable?.count,
						members: picked,
						noun: "requests",
						onAll: (all) =>
							setPicked(
								all && removable
									? { query, except: [], ...removable }
									: { ids: [] },
							),
					}}
					acts={[
						{
							key: "delete",
							label: "Delete",
							destructive: true,
							blocked: count === 0 ? "Choose requests to delete." : undefined,
							confirm: {
								title: "Delete the chosen requests?",
								sentence: "Their logs go with them.",
							},
							onAct: async () => {
								await remove({ requests: selectionOf(picked) });
								setPicked({ ids: [] });
							},
							done: "Requests deleted",
						},
					]}
				/>
			}
		>
			<Toolbar search={{ value: q, onChange: setQ }} />
			<Table
				columns={COLUMNS}
				items={requests}
				row={ROW}
				choose={{
					picked,
					onPick: setPicked,
					all: api.requests.removable.query,
				}}
				empty={
					q
						? {
								sentence: `No request matches "${q}".`,
								act: { label: "Clear search", onAct: () => setQ("") },
							}
						: {
								sentence: "No requests served yet.",
								act: { label: "Open deploys", href: "/deploys" },
							}
				}
			/>
		</Pane>
	);
}
