import type { RosterEntry } from "./shared.ts";

export const qrCodeEntry: RosterEntry = {
	states: ["rest", "loading"],
};

export const QR_CODE =
	"w-full max-w-[calc(20*var(--spacing-line-body))] aspect-square self-center rounded-card bg-qr-tile";
export const QR_CODE_INK = "text-qr-ink";

export const QR_CODE_FAILED = "flex items-center justify-center";
