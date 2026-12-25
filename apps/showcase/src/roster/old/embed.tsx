import { Embed } from "@slotform/react-ui/components/old/embed";
import type { Examples } from "../example.ts";

const REPORT =
	"data:text/html,%3Cbody style='font-family:sans-serif;margin:24px'%3E%3Ch1%3EDeploy report%3C/h1%3E%3Cp%3E42 checks passed.%3C/p%3E%3C/body%3E";

export const examples = {
	report: {
		rest: () => <Embed title="Deploy report" src={REPORT} />,
	},
} satisfies Examples;
