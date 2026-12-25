import { Button } from "@slotform/react-ui/components/old/button";
import { Toolbar } from "@slotform/react-ui/components/old/toolbar";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";
import type { Examples } from "../example.ts";
import { axNode, hostOf, tabTo } from "../host.ts";

const ACCOUNTS = [
	{ value: "acme", label: "Acme" },
	{ value: "globex", label: "Globex" },
];

function pick(value: string) {
	return { value, label: value[0]?.toUpperCase() + value.slice(1) };
}

function Scoped() {
	const [account, setAccount] = useState("acme");
	const [stage, setStage] = useState<string | null>("preview");
	const [branch, setBranch] = useState<string | null>(null);
	const [authors, setAuthors] = useState<string[]>([]);
	return (
		<Toolbar
			scopes={[
				{
					label: "Account",
					options: ACCOUNTS,
					value: account,
					onChange: setAccount,
				},
			]}
			search={{ value: "", onChange: () => {}, placeholder: "Search deploys" }}
			filters={[
				{
					label: "Stage",
					options: ["building", "preview", "production"].map(pick),
					value: stage,
					onChange: setStage,
				},
				{
					label: "Branch",
					options: ["main", "next"].map(pick),
					value: branch,
					onChange: setBranch,
				},
				{
					label: "Author",
					several: true,
					options: ["ana", "mei"].map(pick),
					value: authors,
					onChange: setAuthors,
				},
			]}
		>
			<Button
				act="secondary"
				icon="ArrowUpDown"
				label="Sort"
				onAct={() => {}}
			/>
		</Toolbar>
	);
}

export const examples = {
	deploys: {
		rest: () => (
			<Toolbar
				search={{
					value: "",
					onChange: () => {},
					placeholder: "Search deploys",
				}}
				chips={[
					{ family: "neutral", label: "Branch: main", onRemove: () => {} },
					{ family: "neutral", label: "Author: Ana Ruiz", onRemove: () => {} },
				]}
			>
				<Button
					act="secondary"
					icon="ListFilter"
					label="Filter"
					count={2}
					onAct={() => {}}
				/>
				<Button
					act="secondary"
					icon="ArrowUpDown"
					label="Sort"
					onAct={() => {}}
				/>
			</Toolbar>
		),
	},
	releases: {
		rest: () => (
			<Toolbar
				search={{
					value: "",
					onChange: () => {},
					placeholder: "Search releases",
				}}
				filters={[
					{
						label: "Stage",
						options: [
							{ value: "building", label: "Building" },
							{ value: "preview", label: "Preview" },
							{ value: "production", label: "Production" },
						],
						value: null,
						onChange: () => {},
					},
				]}
			/>
		),
	},
	views: {
		rest: () => (
			<Toolbar
				tabs={[
					{ href: "/deploys", label: "All" },
					{ href: "/requests", label: "Requests" },
					{ href: "/releases", label: "Releases" },
				]}
				search={{ value: "", onChange: () => {} }}
			/>
		),
	},
	scoped: {
		rest: {
			render: () => <Scoped />,
			play: async ({ canvas, loaded }) => {
				const host = hostOf(loaded);
				const wide = innerWidth;
				const across = wide >= 768 ? 320 : 1920;
				for (const width of [wide, across, wide, across, wide]) {
					await host.width(width);
					const scope = await waitFor(() =>
						canvas.getByRole("combobox", { name: /^Account/ }),
					);
					await expect(scope).toHaveTextContent("Account: Acme");
					await axNode(host, "group", "Scope");
					await expect(
						canvas.queryByRole("combobox", { name: /^Stage/ }),
					).toBeNull();
					await expect(canvas.getByText("Stage: Preview")).toBeVisible();
					await expect(canvas.getAllByText(/Account: Acme/)).toHaveLength(1);
					const filters = canvas.getByRole("button", { name: /^Filters/ });
					(document.activeElement as HTMLElement | null)?.blur();
					await tabTo(host, scope);
					await tabTo(host, canvas.getByRole("searchbox", { name: "Search" }));
					await tabTo(host, filters);
				}
			},
		},
	},
} satisfies Examples;
