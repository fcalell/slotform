import { Qr } from "@slotform/react-ui/components/qr";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Qr",
	parameters: { layout: "fullscreen" },
};

export const Usual = () => (
	<Sheet>
		<Qr
			label="Code that adds a device"
			text="https://home.example.org/join#48-27-91-05"
		/>
	</Sheet>
);
