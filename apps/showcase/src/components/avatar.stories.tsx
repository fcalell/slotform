import { Avatar, AvatarStack } from "@slotform/react-ui/components/avatar";
import { Part } from "@slotform/react-ui/components/setting";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Avatar",
	parameters: { layout: "fullscreen" },
};

const PICTURE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 3"><rect width="4" height="3" fill="#8fae7e"/><circle cx="2" cy="1.4" r=".8" fill="#f7efcf"/></svg>')}`;

const PEOPLE = ["Ana Costa", "Mira Lang", "Priya Shah", "Tom Reed", "Leo Park"];

export const Usual = () => (
	<Sheet>
		<Part title="Avatars">
			<div className="flex flex-wrap items-center gap-4">
				<Avatar name="Ana Costa" size="large" src={PICTURE} />
				<Avatar name="Mira Lang" size="large" />
				<Avatar name="Ana Costa" src={PICTURE} />
				{PEOPLE.map((name) => (
					<Avatar key={name} name={name} />
				))}
				<Avatar name="Tom Reed" size="small" />
				<Avatar name="Corner Shop" square />
				<AvatarStack people={PEOPLE.map((name) => ({ name }))} most={3} />
			</div>
		</Part>
	</Sheet>
);
