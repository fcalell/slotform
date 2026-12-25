import {
	type DrawnSheet,
	OpenedSheet,
	useDrawnSheets,
} from "@slotform/ui-core/react/sheets";
import { closeSheets } from "@slotform/ui-core/sheets";
import { isValidElement, type ReactNode, useEffect, useRef } from "react";
import { useRoute } from "../../../lib/navigate.ts";

function Opened(props: { drawn: DrawnSheet; nested: ReactNode }) {
	const { drawn, nested } = props;
	if (!isValidElement(drawn.sheet))
		throw new Error(
			"An act's `sheet` is an element: a component that renders `ActSheet`, as in `sheet: <InviteSheet organizationId={id} />`.",
		);
	return (
		<OpenedSheet value={{ id: drawn.id, open: drawn.open, nested }}>
			{drawn.sheet}
		</OpenedSheet>
	);
}

/** The sheets acts open (`openSheet`, `@slotform/ui-core/sheets`), each later one drawn inside the one before it, as Base UI nests dialogs; a closed one stays mounted, its state kept, while it leaves; as the location changes, the sheets drawn over the location left close, and one opened once the new location is drawn stays. Outside the package's exports: a root container's host draws it. */
export function SheetOutlet() {
	const route = useRoute();
	const sheets = useDrawnSheets();
	const top = sheets.findLast((one) => one.open)?.id ?? 0;
	const shown = useRef({ route, top });
	useEffect(() => {
		if (shown.current.route !== route) closeSheets(shown.current.top);
		shown.current = { route, top };
	}, [route, top]);
	return sheets.reduceRight<ReactNode>(
		(nested, drawn) => <Opened key={drawn.id} drawn={drawn} nested={nested} />,
		null,
	);
}
