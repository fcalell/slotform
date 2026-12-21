import { api } from "@slotform/api";
import { auth } from "@slotform/auth";
import { defineConfig } from "@slotform/cli";
import { cloudflare } from "@slotform/cloudflare";
import { db } from "@slotform/db";
import { query } from "@slotform/query";
import { react } from "@slotform/react";
import { reactUi } from "@slotform/react-ui";
import { screens } from "@slotform/screens";
import { vite } from "@slotform/vite";

export default defineConfig({
	app: { name: "showcase", domain: "showcase.localhost" },
	plugins: [
		vite(),
		react({ title: "Showcase", icon: "/mark.svg" }),
		reactUi(),
		api({
			entities: [
				"activity",
				"deploys",
				"devices",
				"domains",
				"flow",
				"forms",
				"keys",
				"members",
				"projects",
				"releases",
				"requests",
				"settings",
				"sprints",
				"tasks",
				"turns",
				"usage",
				"webhooks",
				"workspaces",
			],
		}),
		db(),
		auth({ organization: true }),
		query(),
		screens(),
		cloudflare(),
	],
});
