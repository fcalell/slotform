import {
	isPlain,
	loadingHold,
	noteUnanswered,
	type ScreenState,
} from "./answers.ts";
import { emptyOf } from "./empty.ts";

type ChannelFixture = (params: Record<string, string>) => unknown;

interface ChannelFrame {
	t: "msg";
	ch: string;
	type: string;
	payload: unknown;
}

function opening(value: unknown): { type: string; payload: unknown } {
	if (isPlain(value)) {
		const keys = Object.keys(value);
		if (
			keys.length === 2 &&
			keys.includes("type") &&
			keys.includes("payload") &&
			typeof value.type === "string"
		)
			return { type: value.type, payload: value.payload };
	}
	return { type: "snapshot", payload: value };
}

type ChannelAnswer = { send: ChannelFrame } | { send?: undefined };

export async function channelAnswer(
	channel: string,
	channels: Record<string, ChannelFixture> | undefined,
	params: Record<string, string>,
	state: ScreenState,
): Promise<ChannelAnswer> {
	const fixture = channels?.[channel];
	if (!fixture) return leaveUnanswered(`no fixture for channel ${channel}`);
	if (state === "loading") return loadingHold;
	try {
		const { type, payload } = opening(fixture(params));
		return {
			send: {
				t: "msg",
				ch: channel,
				type,
				payload: state === "empty" ? await emptyOf(payload) : payload,
			},
		};
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		return leaveUnanswered(
			`the fixture for channel ${channel} threw: ${message}`,
		);
	}
}

function leaveUnanswered(message: string): ChannelAnswer {
	noteUnanswered(message);
	return {};
}

interface Story {
	channels: Record<string, ChannelFixture> | undefined;
	params: Record<string, string>;
	state: ScreenState;
}

let story: Story = { channels: undefined, params: {}, state: "data" };

export function setStory(next: Story): void {
	story = next;
}

export function currentStory(): Story {
	return story;
}
