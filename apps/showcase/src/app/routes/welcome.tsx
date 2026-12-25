import { Button } from "@slotform/react-ui/components/old/button";
import { Gate } from "@slotform/react-ui/components/old/gate";
import { createFileRoute } from "@tanstack/react-router";
import { act } from "../lib/act.ts";

export const Route = createFileRoute("/welcome")({
	component: Welcome,
});

function Welcome() {
	return (
		<Gate
			title="Deploy your first app"
			description={[
				"Connect a repository and Acme builds and deploys every push to main.",
			]}
		>
			<Button label="Connect a repository" onAct={act} />
			<Button act="secondary" label="Start from a template" onAct={act} />
		</Gate>
	);
}
