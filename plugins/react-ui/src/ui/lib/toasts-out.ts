type Out = (sentence: string) => void;

let out: Out | undefined;

export const toastsOut = (): Out | undefined => out;

export function sendToasts(to: Out): void {
	out = to;
}
