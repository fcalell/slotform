import { Dialog } from "@base-ui/react/dialog";
import { cn } from "@slotform/ui-core/cn";
import { useSelections } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import { type Datum, paints } from "@slotform/ui-core/read";
import {
	IMAGE_CLOSE,
	IMAGE_FULL,
	type ImageFit,
	image,
	imagePicture,
} from "@slotform/ui-core/roster/image";
import { IMAGE_FAILED_INK, text } from "@slotform/ui-core/roster/shared";
import { type CSSProperties, useState } from "react";
import { IconButtonBase } from "../../atoms/button/glyph.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import { PAINT_BOX } from "../../lib/paint.tsx";
import { IMAGE_BOX } from "../../lib/walk-classes.ts";
import { SheetLayer } from "../sheet/layer.tsx";

const PRESS = "hover:border-edge-hover active:border-ink-body";
const PICTURE = "block object-cover";
const FETCHING = "absolute inset-0 opacity-0";
const BOXED = "absolute inset-0 h-full";
const TOP = "object-top";
const FAILED = "flex flex-col items-center justify-center";
const ALT = "min-w-0 max-w-full text-center";
const VIEW = "relative flex size-full items-center justify-center";
const FULL_PICTURE =
	"block max-h-full max-w-full object-contain pointer-events-auto";
const CLOSE_LAYER =
	"absolute inset-0 flex items-start justify-end pointer-events-none";
const STEP_LAYER =
	"absolute inset-0 flex items-center justify-between pointer-events-none";
const HIT = "flex pointer-events-auto";
const KEYS = "contents";

type Status = "pending" | "loaded" | "failed";

interface PictureTileProps {
	src: Datum<string>;
	alt: string;
	fit: ImageFit;
	box: CSSProperties | undefined;
	onOpen?: (src: string) => void;
}

/** The picture in a hairline frame at its fit: painted while its address is a selection still to land, a skeleton while the bytes come, failed an `ImageOff` glyph in the meta ink (over the alt on the content fit, the alt its tooltip otherwise; an empty address is a failed one), and a button that opens it once its address is here, given `onOpen`. */
export function PictureTile({
	src: given,
	alt,
	fit,
	box,
	onOpen,
}: PictureTileProps) {
	const [named] = useSelections([given]);
	const src = named.painted ? "" : named.value;
	const [seen, setSeen] = useState<{ src: string; status: Status }>();
	const status =
		src === "" ? "failed" : seen?.src === src ? seen.status : "pending";
	const settle = (settled: Status) => setSeen({ src, status: settled });
	const fetched = (node: HTMLImageElement | null) => {
		if (node?.complete && status === "pending")
			settle(node.naturalWidth > 0 ? "loaded" : "failed");
	};
	if (named.painted && !paints(named)) return null;
	if (named.painted)
		return (
			<div
				aria-hidden
				inert
				style={box}
				className={cn(image({ fit }), IMAGE_BOX, PAINT_BOX)}
			/>
		);
	if (status === "failed")
		return (
			<div
				style={box}
				title={fit === "content" ? undefined : alt}
				className={cn(image({ fit, state: "error" }), FAILED, IMAGE_FAILED_INK)}
			>
				<Icon name="ImageOff" fit={fit === "mini" ? "meta" : undefined} />
				{fit === "content" ? (
					<span className={cn(text({ role: "meta" }), ALT)}>{alt}</span>
				) : null}
			</div>
		);
	const framed = cn(
		image({ fit, state: status === "pending" ? "loading" : "rest" }),
		IMAGE_BOX,
	);
	const picture = (
		<img
			ref={fetched}
			src={src}
			alt={alt}
			onLoad={() => settle("loaded")}
			onError={() => settle("failed")}
			className={cn(
				imagePicture({ fit }),
				status === "pending" ? FETCHING : PICTURE,
				status === "loaded" && box && BOXED,
				fit === "tile" && TOP,
			)}
		/>
	);
	if (!onOpen)
		return (
			<div
				aria-busy={status === "pending" || undefined}
				style={box}
				className={framed}
			>
				{picture}
			</div>
		);
	return (
		<button
			type="button"
			aria-busy={status === "pending" || undefined}
			onClick={() => onOpen(src)}
			style={box}
			className={cn(framed, PRESS)}
		>
			{picture}
		</button>
	);
}

interface PictureSteps {
	onPrevious: (() => void) | undefined;
	onNext: (() => void) | undefined;
}

/** The full picture over the scrim, contain-fit inside the page inset, with a lifted Close act, Escape and a press outside; given steps, a lifted Previous and Next beside it and the arrow keys. */
export function PictureView(props: {
	open: boolean;
	onClose: () => void;
	/** The picture's address; a selection still to land draws no picture yet. */
	src: Datum<string>;
	alt: string;
	steps?: PictureSteps;
}) {
	const words = useWords();
	const { steps } = props;
	const [named] = useSelections([props.src]);
	const src = named.painted ? undefined : named.value;
	const step = (event: React.KeyboardEvent) => {
		if (!steps) return;
		const to =
			event.key === "ArrowLeft"
				? steps.onPrevious
				: event.key === "ArrowRight"
					? steps.onNext
					: undefined;
		if (!to) return;
		event.preventDefault();
		to();
	};
	return (
		<SheetLayer
			open={props.open}
			onClose={props.onClose}
			label={props.alt}
			place="view"
		>
			{/* biome-ignore lint/a11y/noStaticElementInteractions: catches the arrow keys bubbling from the view's buttons */}
			<div className={KEYS} onKeyDown={step}>
				<div className={cn(IMAGE_FULL, VIEW)}>
					{src ? (
						<img src={src} alt={props.alt} className={FULL_PICTURE} />
					) : null}
				</div>
				{steps ? (
					<div className={cn(IMAGE_FULL, STEP_LAYER)}>
						<StepAct
							icon="ChevronLeft"
							label={words.previous}
							onAct={steps.onPrevious}
						/>
						<StepAct
							icon="ChevronRight"
							label={words.next}
							onAct={steps.onNext}
						/>
					</div>
				) : null}
				<div className={cn(IMAGE_FULL, CLOSE_LAYER)}>
					<span className={cn(IMAGE_CLOSE, HIT)}>
						<Dialog.Close
							render={<IconButtonBase icon="X" label={words.close} />}
						/>
					</span>
				</div>
			</div>
		</SheetLayer>
	);
}

function StepAct(props: {
	icon: "ChevronLeft" | "ChevronRight";
	label: string;
	onAct: (() => void) | undefined;
}) {
	if (!props.onAct) return <span />;
	return (
		<span className={cn(IMAGE_CLOSE, HIT)}>
			<IconButtonBase
				icon={props.icon}
				label={props.label}
				onClick={props.onAct}
			/>
		</span>
	);
}
