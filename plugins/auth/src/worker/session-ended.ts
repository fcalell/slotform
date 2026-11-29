import { channel } from "node:diagnostics_channel";

export const SESSION_ENDED_CHANNEL = "slotform:auth:session-ended";

const ended = channel(SESSION_ENDED_CHANNEL);

export function publishSessionEnded(session: {
	id: string;
	userId: string;
}): void {
	if (!ended.hasSubscribers) return;
	ended.publish({ sessionId: session.id, userId: session.userId });
}
