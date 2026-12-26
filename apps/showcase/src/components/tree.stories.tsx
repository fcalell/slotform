import {
	type Branch,
	Switcher,
	Tree,
} from "@slotform/react-ui/components/tree";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Tree",
	parameters: { layout: "fullscreen" },
};

const PLACES: Branch[] = [
	{ key: "inbox", label: "Inbox", icon: "Inbox", href: "/inbox", count: 12 },
	{ key: "people", label: "People", icon: "Users", href: "/people" },
	{
		key: "projects",
		label: "Projects",
		icon: "Folder",
		href: "/projects",
		children: [
			{
				key: "shop",
				label: "Shop",
				href: "/projects/shop",
				children: [
					{
						key: "orders",
						label: "Orders",
						href: "/projects/shop/orders",
						count: 4,
					},
					{ key: "stock", label: "Stock", href: "/projects/shop/stock" },
				],
			},
			{ key: "site", label: "Website", href: "/projects/site" },
		],
	},
	{ key: "data", label: "Data", icon: "Database", href: "/data" },
];

export const Usual = () => {
	const [now, setNow] = useState("Corner Shop");
	return (
		<Sheet>
			<nav
				aria-label="Places"
				className="flex w-64 flex-col gap-4 rounded-2xl bg-ground p-3"
			>
				<Switcher
					label="Workspaces"
					names={[
						{ name: "Corner Shop", line: "6 people" },
						{ name: "Harbour Studio", line: "2 people" },
					]}
					now={now}
					onSwitch={setNow}
				/>
				<Tree branches={PLACES} at="orders" />
			</nav>
		</Sheet>
	);
};
