import { Digits } from "@slotform/react-ui/components/digits";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Digits",
	parameters: { layout: "fullscreen" },
};

export const Usual = () => (
	<Sheet>
		<Digits code="48 27" />
	</Sheet>
);
