import { ShellHome } from "@slotform/ui-core/react/frame";
import { useWords } from "@slotform/ui-core/react/words";
import type { ReactNode } from "react";
import { use } from "react";
import { Button } from "../old/components/button/index.tsx";
import { Gate } from "../old/components/gate/index.tsx";
import { MissingBase } from "../old/components/missing/base.tsx";
import { Pane } from "../old/components/pane/index.tsx";
import { InPane } from "./container.ts";

interface NotFoundRouter {
	update(options: { defaultNotFoundComponent: () => ReactNode }): void;
}

function NotFound() {
	const words = useWords();
	const home = use(ShellHome);
	const inPane = use(InPane);
	if (home === undefined)
		return (
			<Gate title={words.notFound} description={[words.nowhere]}>
				<Button href="/" label={words.back} />
			</Gate>
		);
	const missing = <MissingBase sentence={words.nowhere} act={home} />;
	if (inPane) return missing;
	return (
		<Pane title={words.notFound} record={{}}>
			{missing}
		</Pane>
	);
}

export function bindNotFound(router: NotFoundRouter): void {
	router.update({ defaultNotFoundComponent: NotFound });
}
