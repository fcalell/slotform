import { Image } from "@slotform/react-ui/components/old/image";
import type { Examples } from "../example.ts";
import { readIn } from "../reads.ts";

const PREVIEW =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1600' height='1000'%3E%3Crect width='1600' height='1000' fill='%232f3a45'/%3E%3Crect x='120' y='120' width='640' height='72' rx='12' fill='%239fb7c9'/%3E%3Crect x='120' y='260' width='1360' height='560' rx='24' fill='%233d4a57'/%3E%3C/svg%3E";
const LOGO =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Crect width='64' height='64' rx='14' fill='%232f3a45'/%3E%3Cpath d='M14 46 32 14l18 32h-9l-9-17-9 17z' fill='%239fb7c9'/%3E%3C/svg%3E";

export const examples = {
	preview: {
		rest: () => (
			<Image src={PREVIEW} alt="Preview of the deploy" aspect={16 / 10} />
		),
		loading: () => (
			<Image
				src={readIn("image/preview", "loading", PREVIEW, "")}
				alt="Preview of the deploy"
				aspect={16 / 10}
			/>
		),
		error: () => <Image src="" alt="Preview of the deploy" aspect={16 / 10} />,
	},
	logo: {
		rest: () => <Image fit="thumb" src={LOGO} alt="Logo of the project" />,
		error: () => <Image fit="thumb" src="" alt="Logo of the project" />,
	},
} satisfies Examples;
