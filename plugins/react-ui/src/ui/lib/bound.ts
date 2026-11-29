const BOUND = /((?<!\S)-+[^\s-]+(?:-+\d[^\s-]*)*-*)/;

/** A text split into the pieces that stay whole: the odd entries are a flag and its trailing hyphens, the even ones are text the browser breaks as it does (after a hyphen, never before one). */
export function boundPieces(code: string): string[] {
	return code.split(BOUND);
}
