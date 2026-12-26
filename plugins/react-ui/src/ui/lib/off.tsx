import type { ReactNode } from "react";

export function Off({
	when,
	children,
}: {
	when: boolean;
	children: ReactNode;
}) {
	return (
		<span inert={when} className={when ? "contents *:opacity-35!" : "contents"}>
			{children}
		</span>
	);
}
