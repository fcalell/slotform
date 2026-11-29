import type { Session, User } from "better-auth";

export const user: User = {
	id: "user_screens",
	name: "Alex Morgan",
	email: "alex.morgan@example.com",
	emailVerified: true,
	image: null,
	createdAt: new Date("2026-01-05T09:00:00.000Z"),
	updatedAt: new Date("2026-01-05T09:00:00.000Z"),
};

export const session: Session = {
	id: "session_screens",
	token: "screens",
	userId: user.id,
	ipAddress: null,
	userAgent: null,
	createdAt: new Date("2026-01-05T09:00:00.000Z"),
	updatedAt: new Date("2026-01-05T09:00:00.000Z"),
	expiresAt: new Date("2099-01-01T00:00:00.000Z"),
};
