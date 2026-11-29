import { ORPCError } from "@orpc/client";

export function isNotFound(error: unknown): boolean {
	return error instanceof ORPCError && error.code === "NOT_FOUND";
}
