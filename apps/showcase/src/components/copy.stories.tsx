import {
	ActBox,
	CopyBox,
	CopyButton,
} from "@slotform/react-ui/components/copy";
import { Form, Setting } from "@slotform/react-ui/components/setting";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Copy",
	parameters: { layout: "fullscreen" },
};

export const Usual = () => (
	<Sheet>
		<CopyBox
			label="the command"
			text="npx example@latest join https://home.example.org --code 48-27-91-05"
		/>
		<Form>
			<Setting label="Key" hint="It is hidden again after 30 seconds.">
				<CopyBox label="the key" text="example-key-7d1f-c03b" />
			</Setting>
			<Setting label="Model">
				<ActBox act={{ icon: "FileUp", label: "Replace", onAct: () => {} }}>
					hey-cottage.onnx
				</ActBox>
			</Setting>
		</Form>
		<CopyButton label="Copy all" text={"amber-1042\nbirch-7718"} />
	</Sheet>
);
