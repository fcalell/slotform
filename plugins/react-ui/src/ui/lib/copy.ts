import { useWords } from "@slotform/ui-core/react/words";
import { useEffect, useState } from "react";
import { toast } from "./toast.ts";

const COPIED_MS = 2000;

export function useCopy(): [done: boolean, copy: (text: string) => void] {
	const words = useWords();
	const [copied, setCopied] = useState(0);
	useEffect(() => {
		if (copied === 0) return;
		const timer = setTimeout(() => setCopied(0), COPIED_MS);
		return () => clearTimeout(timer);
	}, [copied]);
	const copy = (text: string) => {
		Promise.resolve()
			.then(() => navigator.clipboard.writeText(text))
			.then(
				() => setCopied((count) => count + 1),
				() => toast(words.copyFailed, { tone: "failed" }),
			);
	};
	return [copied > 0, copy];
}
