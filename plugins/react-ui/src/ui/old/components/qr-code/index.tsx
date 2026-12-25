import { cn } from "@slotform/ui-core/cn";
import { qrModules, qrTooLong } from "@slotform/ui-core/qr";
import { useSelections } from "@slotform/ui-core/react/read";
import { type Datum, dev, paints } from "@slotform/ui-core/read";
import {
	QR_CODE,
	QR_CODE_FAILED,
	QR_CODE_INK,
} from "@slotform/ui-core/roster/qr-code";
import {
	IMAGE_FAILED_GLYPH,
	IMAGE_FAILED_INK,
} from "@slotform/ui-core/roster/shared";
import { useEffect, useMemo } from "react";
import { PAINT_BOX } from "../../../lib/paint.tsx";
import { Icon } from "../../atoms/icon/index.tsx";

const DRAWING = "block size-full";

/** A code a camera reads. */
export interface QrCodeProps {
	/** The text the code carries (an address). A selection paints the tile, inert, until its read lands. Never drawn as words nor read aloud: the label names the code, and the link beside it carries the text. */
	value: Datum<string>;
	/** What the code is for, its accessible name ("Code that adds a device"): a phrase. */
	label: string;
}

/** The code's modules, crisp-edged in the dark ink on a light tile in both modes, inside a four-module quiet zone. */
export function QrCode({ value: given, label }: QrCodeProps) {
	const [named] = useSelections([given]);
	const text = named.painted ? undefined : named.value;
	const code = useMemo(
		() => (text === undefined ? undefined : qrModules(text)),
		[text],
	);
	useEffect(() => {
		if (text !== undefined && code === undefined && dev())
			console.error(qrTooLong(text));
	}, [text, code]);
	if (named.painted && !paints(named)) return null;
	if (text === undefined)
		return <div aria-hidden inert className={cn(QR_CODE, PAINT_BOX)} />;
	if (code === undefined)
		return (
			<div
				role="img"
				aria-label={label}
				className={cn(QR_CODE, QR_CODE_FAILED, IMAGE_FAILED_INK)}
			>
				<Icon name={IMAGE_FAILED_GLYPH} />
			</div>
		);
	return (
		<div role="img" aria-label={label} className={cn(QR_CODE, QR_CODE_INK)}>
			<svg
				aria-hidden="true"
				viewBox={`0 0 ${code.side} ${code.side}`}
				shapeRendering="crispEdges"
				className={DRAWING}
			>
				<path d={code.path} fill="currentColor" />
			</svg>
		</div>
	);
}
