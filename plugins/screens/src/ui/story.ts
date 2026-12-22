import type { ScreenState } from "./answers.ts";

export type ChannelFixture = (params: Record<string, string>) => unknown;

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
