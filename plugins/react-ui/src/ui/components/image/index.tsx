import type { Datum } from "@slotform/ui-core/read";
import { IMAGE_CAP_LINES, imageAspect } from "@slotform/ui-core/roster/image";
import { useState } from "react";
import type { Closed } from "../../lib/closed.ts";
import { PictureTile, PictureView } from "./base.tsx";

interface ImageBase extends Closed {
	src: Datum<string>;
	alt: string;
}

type ImageSize =
	| {
			fit: "thumb";
			aspect?: never;
	  }
	| {
			fit?: "content";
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
