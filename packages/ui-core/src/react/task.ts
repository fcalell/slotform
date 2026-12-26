import { createContext } from "react";
import type { TaskIdentity } from "../task.ts";

/** Where the app's calls go: the installation it talks to, by a name of its own, and that server's origin. */
export type Destination = Pick<TaskIdentity, "installation" | "origin">;

/** The destination the screens below talk to, which an app that switches servers sets; without one it is the page's own. */
export const DestinationContext = createContext<Destination | undefined>(
	undefined,
);
