import {
	Actions,
	Button,
	ButtonIcon,
	ButtonText,
	StatusLine,
} from "@slotform/react-ui/components/button";
import { Group } from "@slotform/react-ui/components/row";
import { refuse, Sheet, wait } from "./sheet.tsx";

export default {
	title: "Components/Button",
	parameters: { layout: "fullscreen" },
};

const nothing = () => {};

export const Usual = () => (
	<Sheet>
		<Group title="At the foot of a pane">
			<Actions>
				<Button size="large" label="Decline" onAct={nothing} />
				<Button size="large" primary label="Approve" onAct={nothing} />
			</Actions>
		</Group>
		<Group title="One act, with a status">
			<Actions question="The front door is locked. Unlock it?">
				<Button size="large" label="Cancel" onAct={nothing} />
				<Button size="large" primary label="Unlock" onAct={nothing} />
			</Actions>
			<Actions status="2 of 3 answered">
				<Button size="large" primary label="Next" onAct={nothing} />
			</Actions>
		</Group>
		<Group title="Two with long words">
			<Actions>
				<Button size="large" label="Use a recovery code" onAct={nothing} />
				<Button size="large" primary label="Add it again" onAct={nothing} />
			</Actions>
		</Group>
		<Group title="In the content">
			<div className="grid gap-3">
				<Button narrow label="Add a provider" onAct={nothing} />
				<Button narrow primary icon="Plus" label="Add" onAct={nothing} />
				<Button narrow label="Open the handbook" href="/home" />
				<Button narrow reveals label="Show the whole page" onAct={nothing} />
			</div>
		</Group>
		<Group title="Several of one kind, one of them on">
			<div className="grid grid-cols-3 gap-2">
				<Button size="small" label="Good night" onAct={nothing} />
				<Button size="small" pressed label="Film" onAct={nothing} />
				<Button
					size="small"
					label="Everybody leaves for the day"
					onAct={nothing}
				/>
			</div>
		</Group>
		<Group title="Words alone">
			<StatusLine text="Moved to the archive.">
				<ButtonText label="Undo" onAct={nothing} />
			</StatusLine>
			<StatusLine text="Ask is open.">
				<ButtonText icon="MessageCircle" label="Ask" pressed onAct={nothing} />
			</StatusLine>
		</Group>
		<Group title="Icons">
			<div className="flex items-center gap-2">
				<ButtonIcon icon="Plus" label="Add" onAct={nothing} />
				<ButtonIcon
					icon="SlidersHorizontal"
					label="Filters"
					onAct={nothing}
					open
				/>
				<ButtonIcon icon="Mic" label="Speak" place="field" onAct={nothing} />
				<ButtonIcon icon="X" label="Dismiss" place="strip" onAct={nothing} />
				<ButtonIcon
					icon="Pause"
					solid
					label="Pause"
					place="line"
					onAct={nothing}
				/>
			</div>
		</Group>
	</Sheet>
);

export const Blocked = () => (
	<Sheet>
		<Actions>
			<Button size="large" label="Cancel" onAct={nothing} />
			<Button
				size="large"
				primary
				label="Send"
				blocked="Wait until the file is uploaded."
				onAct={nothing}
			/>
		</Actions>
		<div className="flex gap-2">
			<ButtonIcon
				icon="Trash2"
				label="Delete"
				blocked="Only its owner can delete it."
				onAct={nothing}
			/>
			<ButtonText label="Undo" blocked="It is too late." onAct={nothing} />
		</div>
	</Sheet>
);

export const Working = () => (
	<Sheet>
		<p>Press one. It stays pale until the answer comes.</p>
		<Actions>
			<Button size="large" primary label="Approve" onAct={wait} />
		</Actions>
	</Sheet>
);

export const Failing = () => (
	<Sheet>
		<p>Press it. The failure shows as a notice, inside a shell.</p>
		<Actions>
			<Button size="large" primary label="Approve" onAct={refuse} />
		</Actions>
	</Sheet>
);
