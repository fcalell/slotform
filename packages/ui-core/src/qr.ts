import { correction, generate } from "lean-qr";

const QR_QUIET = 4;

export interface QrModules {
	side: number;
	path: string;
}

export function qrModules(text: string): QrModules | undefined {
	let code: ReturnType<typeof generate>;
	try {
		code = generate(text, { minCorrectionLevel: correction.M });
	} catch (error) {
		if ((error as { code?: unknown }).code === 4) return undefined;
		throw error;
	}
	const runs: string[] = [];
	for (let y = 0; y < code.size; y++) {
		let start = -1;
		for (let x = 0; x <= code.size; x++) {
			const dark = x < code.size && code.get(x, y);
			if (dark && start < 0) start = x;
			if (!dark && start >= 0) {
				const run = x - start;
				runs.push(`M${start + QR_QUIET} ${y + QR_QUIET}h${run}v1h-${run}z`);
				start = -1;
			}
		}
	}
	return { side: code.size + 2 * QR_QUIET, path: runs.join("") };
}

export function qrTooLong(text: string): string {
	return `QrCode: no code holds a text of ${text.length} characters`;
}
