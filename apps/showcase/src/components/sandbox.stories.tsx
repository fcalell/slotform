import { Sandbox } from "@slotform/react-ui/components/sandbox";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Sandbox",
	parameters: { layout: "fullscreen" },
};

const PAGE = `data:text/html,${encodeURIComponent(
	"<body style='font:16px system-ui;padding:24px'><p>Sources by age</p><script>document.body.append(new Date().getFullYear())</script></body>",
)}`;

export const Usual = () => (
	<Sheet>
		<Sandbox title="Sources by age" src={PAGE} />
	</Sheet>
);
