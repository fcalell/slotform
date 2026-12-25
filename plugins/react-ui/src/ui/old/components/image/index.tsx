import type { Datum } from "@slotform/ui-core/read";
import { IMAGE_CAP_LINES, imageAspect } from "@slotform/ui-core/roster/image";
import { useState } from "react";
import type { Closed } from "../../../lib/closed.ts";
import { PictureTile, PictureView } from "./base.tsx";

interface ImageBase extends Closed {
	/** The picture's address. A selection paints the tile, inert, until its read lands. */
	src: Datum<string>;
	/** What the picture shows: the button's accessible name, the failed shape's words and the full view's name (a sentence; wraps in the failed shape). */
	alt: string;
}

type ImageSize =
	| {
			/** A square tile at the thumbnail size, cover-cropped whatever the picture's shape. */
			fit: "thumb";
			/** A thumbnail is a square: it takes no aspect. */
			aspect?: never;
	  }
	| {
			/** The container's width at the picture's `aspect`, capped in height (the default). */
			fit?: "content";
			/** The picture's width over its height (`16 / 9`): its box stands at it in every state. */
			aspect: number;
	  };

/** A picture that opens full size. */
export type ImageProps = ImageBase & ImageSize;

/** The picture in a hairline frame, cover-cropped to its tile or its cap. */
export function Image({ src, alt, fit, aspect }: ImageProps) {
	const place = fit ?? "content";
	const [open, setOpen] = useState<string>();
	const ratio = imageAspect(place, aspect);
	const box =
		ratio === undefined
			? undefined
			: {
					aspectRatio: ratio,
					maxWidth: `calc(${IMAGE_CAP_LINES} * var(--spacing-line-body) * ${ratio})`,
				};
	return (
		<>
			<PictureTile src={src} alt={alt} fit={place} box={box} onOpen={setOpen} />
			<PictureView
				open={open !== undefined}
				onClose={() => setOpen(undefined)}
				src={open ?? ""}
				alt={alt}
			/>
		</>
	);
}
