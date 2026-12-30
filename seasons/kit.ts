// What the seasons on the message field are drawn with. All places are in pixels from the upper left corner of the
// field: what stands on it is above 0, what is in it below.

import { type Pen, relief } from "../scenes/kit.ts";

export type Field = {
	readonly width: number;
	readonly height: number;
	/** Of its corners. */
	readonly radius: number;
	/** Light text on a dark field. */
	readonly isDark: boolean;
};

export type Pointer = {
	readonly x: number;
	readonly y: number;
	/** Pixels a second. */
	readonly across: number;
	readonly down: number;
};

/** One season on one field. It is made anew for another width or other colors, and may grow higher as it is. */
export type Show = {
	step(seconds: number, field: Field, pointer: Pointer | undefined): void;
	/** `scale`: pixels of the canvas for one of the page. */
	draw(pen: Pen, field: Field, scale: number): void;
};

/** How far down the upper edge of the field is at `x`: its corners are round. */
export function edgeAt({ width, radius }: Field, x: number): number {
	const inward = Math.min(x, width - x);
	if (inward >= radius) return 0;
	const left = radius - Math.max(0, inward);
	return radius - Math.sqrt(radius * radius - left * left);
}

/** Uneven, about -1 to 1, along the edge. */
export const uneven = (seed: number, x: number) =>
	(relief(seed, x / 31, x / 57, 0) + 0.5 * relief(seed + 5, x / 11, x / 17, 0)) / 1.2;

export function inField(pen: Pen, { width, height, radius }: Field, paint: () => void): void {
	pen.save();
	pen.beginPath();
	pen.roundRect(0, 0, width, height, radius);
	pen.clip();
	paint();
	pen.restore();
}

export type Picture = { readonly canvas: HTMLCanvasElement; readonly width: number; readonly height: number };

/** Painted once, then only laid down. */
export function pictureOf(width: number, height: number, scale: number, paint: (pen: Pen) => void): Picture {
	const canvas = document.createElement("canvas");
	canvas.width = Math.max(1, Math.ceil(width * scale));
	canvas.height = Math.max(1, Math.ceil(height * scale));
	const pen = canvas.getContext("2d")!;
	pen.scale(scale, scale);
	paint(pen);
	return { canvas, width, height };
}

/** Keeps what `make` gives until `key` is another. */
export function keeper<Kept>(): (key: string, make: () => Kept) => Kept {
	let kept: { readonly key: string; readonly value: Kept } | undefined;
	return (key, make) => {
		if (kept?.key !== key) kept = { key, value: make() };
		return kept.value;
	};
}

/** With its middle at a place, turned, and as wide as `across` of itself: a leaf that turns over gets narrow. */
export function lay(pen: Pen, picture: Picture, x: number, y: number, turn = 0, size = 1, across = 1): void {
	pen.save();
	pen.translate(x, y);
	pen.rotate(turn);
	pen.scale(size * across, size);
	pen.drawImage(picture.canvas, -picture.width / 2, -picture.height / 2, picture.width, picture.height);
	pen.restore();
}

export function oval(pen: Pen, x: number, y: number, long: number, wide: number, turn = 0): void {
	pen.beginPath();
	pen.ellipse(x, y, long, wide, turn, 0, Math.PI * 2);
	pen.fill();
}
