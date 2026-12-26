import { useWords } from "@slotform/ui-core/react/words";
import { type ReactNode, use } from "react";
import { Actions, Button } from "../components/button/index.tsx";
import { Pane, PlacesMenu } from "../components/pane/index.tsx";
import { Note } from "../components/row/index.tsx";
import { Gate, Panes } from "../components/shell/index.tsx";
import { InPanes } from "./panes.ts";

interface NotFoundRouter {
	update(options: { defaultNotFoundComponent: () => ReactNode }): void;
}

function NotFound() {
	const words = useWords();
	const inShell = use(PlacesMenu) !== undefined;
	const inPanes = use(InPanes);
	const pane = (
		<Pane
			place
			name={words.notFound}
			foot={
				<Actions>
					<Button size="large" label={words.back} href="/" />
				</Actions>
			}
		>
			<Note icon="SearchX" title={words.notFound}>
				<p>{words.nowhere}</p>
			</Note>
		</Pane>
	);
	if (inPanes) return pane;
	return inShell ? <Panes front="left" left={pane} /> : <Gate>{pane}</Gate>;
}

export function bindNotFound(router: NotFoundRouter): void {
	router.update({ defaultNotFoundComponent: NotFound });
}
