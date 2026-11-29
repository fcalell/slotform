import type { IconName } from "../icon-name.ts";
import type { RosterEntry } from "./shared.ts";

export const qrCodeEntry: RosterEntry = {
	props: ["value", "label"],
	draws: ["PAINT.kind.box", "QR_CODE", "QR_CODE_INK", "QR_CODE_FAILED"],
	states: ["rest", "loading"],
	motion: ["wait"],
	owns: {
		colors: ["qr-tile", "qr-ink", "skeleton"],
		radii: ["card"],
		sizes: ["line-body"],
	},
};

export const QR_CODE =
	"w-full max-w-[calc(20*var(--spacing-line-body))] aspect-square self-center rounded-card bg-qr-tile";
export const QR_CODE_INK = "text-qr-ink";

export const QR_CODE_FAILED = "flex items-center justify-center";
export const QR_CODE_FAILED_GLYPH: IconName = "ImageOff";
