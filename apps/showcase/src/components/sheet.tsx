import type { ReactNode } from "react";

export function Sheet({ children }: { children: ReactNode }) {
	return (
		<div
			data-look=""
			className="@container/app min-h-dvh bg-page p-5 font-sans text-ink antialiased"
		>
			<div className="mx-auto grid max-w-194 grid-cols-1 gap-8">{children}</div>
		</div>
	);
}

export const wait = () => new Promise<never>(() => {});

export const refuse = () =>
	Promise.reject(new Error("The server did not answer."));

export const refuseLate = () =>
	new Promise<never>((_, reject) => {
		setTimeout(() => reject(new Error("The server did not answer.")), 1500);
	});
