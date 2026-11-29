import { type ReactNode, useEffect, useRef } from "react";

export const hang = () => new Promise<never>(() => {});

export function Pressed(props: { children: ReactNode }) {
	const root = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const scene = requestAnimationFrame(() => {
			for (const button of root.current?.querySelectorAll("button") ?? [])
				button.click();
		});
		return () => cancelAnimationFrame(scene);
	}, []);
	return (
		<div ref={root} className="contents">
			{props.children}
		</div>
	);
}
