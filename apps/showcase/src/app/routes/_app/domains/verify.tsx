import { Button } from "@slotform/react-ui/components/old/button";
import { Form } from "@slotform/react-ui/components/old/form";
import { Pane } from "@slotform/react-ui/components/old/pane";
import { Section } from "@slotform/react-ui/components/old/section";
import { Text } from "@slotform/react-ui/components/old/text";
import { createFileRoute } from "@tanstack/react-router";
import { api } from "../../../lib/api.ts";

export const Route = createFileRoute("/_app/domains/verify")({
	component: Verify,
});

const DOMAIN = "shop.acme.dev";

function Verify() {
	return (
		<Pane title="Verify domain" record={{}}>
			<Section
				items={[
					{
						key: "domain",
						leading: { icon: "Globe" },
						title: DOMAIN,
						facts: ["acme-web", "Production"],
						href: "/domains",
					},
				]}
			/>
			<Text>
				Enter the six-digit code from the TXT record we added to {DOMAIN}.
			</Text>
			<Form
				act={api.domains.verify.mutation()}
				given={{ name: DOMAIN }}
				values={{ code: "482913" }}
				fields={{ code: { label: "Code" } }}
				submit={{ label: "Verify", done: `${DOMAIN} verified` }}
			/>
			<Button href="#record" label="Show the DNS record again" />
		</Pane>
	);
}
