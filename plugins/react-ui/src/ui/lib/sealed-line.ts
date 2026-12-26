import type { IconName } from "@slotform/ui-core/descriptors";
import type { LucideIconData } from "lucide-react";

export const HELLO = "sealed:";

export interface Face {
	readonly family: string;
	readonly source: ArrayBuffer;
	readonly weight: string;
	readonly style: string;
}

export interface SealedLook {
	readonly dark: boolean;
	readonly accent: string;
	readonly lang: string;
	/** The width of the whole app, which decides how large its controls are. */
	readonly across: number;
}

export type Told =
	| { readonly look: SealedLook }
	| { readonly faces: readonly Face[] }
	| { readonly glyph: IconName; readonly data: LucideIconData }
	| { readonly alive: number }
	| { readonly say: unknown };

export type Heard =
	| { readonly height: number }
	| { readonly glyph: string }
	| { readonly alive: number }
	| { readonly toast: string }
	| { readonly leaves: true }
	| { readonly failed: true }
	| { readonly say: unknown };

declare global {
	interface Window {
		readonly sealed: Promise<MessagePort>;
	}
}

let port: MessagePort | undefined;
const early: Heard[] = [];

export function tell(heard: Heard): void {
	if (port) port.postMessage(JSON.stringify(heard));
	else early.push(heard);
}

export function openLine(hear: (told: Told) => void): void {
	void window.sealed.then((given) => {
		port = given;
		given.onmessage = ({ data }: MessageEvent<Told>) => hear(data);
		for (const heard of early.splice(0)) tell(heard);
	});
}
