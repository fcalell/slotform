import { QrCode } from "@slotform/react-ui/components/old/qr-code";
import type { Examples } from "../example.ts";
import { readIn } from "../reads.ts";

const PAIRING = "https://deploys.northwind.dev/devices/add?code=7KQ2-M9XD";

export const examples = {
	device: {
		rest: () => <QrCode label="Code that adds a device" value={PAIRING} />,
		loading: () => (
			<QrCode
				label="Code that adds a device"
				value={readIn("qr-code/device", "loading", PAIRING, "")}
			/>
		),
	},
} satisfies Examples;
