// What the scenes are drawn with.

import { laid, type Palette } from "../glass.ts";
import { alpha } from "../../kit/tokens.ts";
import type { Spot } from "./city.ts";

export type Pen = CanvasRenderingContext2D;

export type Moment = {
	readonly width: number;
	readonly height: number;
	/** In seconds, already faster or slower as asked. */
	readonly time: number;
	/** 0 to 1. */
	readonly density: number;
	readonly seed: number;
	readonly palette: Palette;
	/** Asks for this moment once more, when a part of it is finished (`layer`). Without it all is finished at once. */
	readonly again?: () => void;
	/** Someone plays in front of it: it leaves out what the play mode has too. */
	readonly isPlayed?: boolean;
	/** For a scene that follows the clock: the time it is, and where. */
	readonly now?: number;
	readonly spot?: Spot;
};

export type Scene = {
	/** How often a second it is drawn. */
	readonly rate: number;
	/** The same while someone plays in front of it, where that differs. */
	readonly played?: number;
	/** The share of the window's pixels it is drawn in: a soft scene needs few. */
	readonly detail: number;
	/** The time a still picture of it shows. */
	readonly still: number;
	readonly draw: (pen: Pen, moment: Moment) => void;
	/** The colors from top to bottom that are there until all of it is finished. */
	readonly plain?: (moment: Moment) => readonly string[];
};

export const TURN = Math.PI * 2;

/** Always the same number, 0 to 1, for the same three. */
export function random(seed: number, one: number, other = 0): number {
	let mix = Math.imul(seed + 1, 0x9e3779b1) ^ Math.imul(one + 1, 0x85ebca6b) ^ Math.imul(other + 1, 0xc2b2ae35);
	mix = Math.imul(mix ^ (mix >>> 15), 0x2c1b3c6d);
	mix = Math.imul(mix ^ (mix >>> 12), 0x297a2d39);
	return ((mix ^ (mix >>> 15)) >>> 0) / 0x1_0000_0000;
}

/** Smooth hills and valleys, -1 to 1, from a few waves. */
export const relief = (seed: number, x: number, y: number, time: number): number =>
	(Math.sin(x * 1.3 + seed + time) +
		Math.sin(y * 1.7 - time * 0.8 + seed * 2) +
		Math.sin((x + y) * 0.9 + time * 0.5 + seed * 3)) /
	3;

export const wrapped = (value: number, size: number) => ((value % size) + size) % size;
export const inkOf = (palette: Palette, at: number) => palette.inks[Math.floor(at * 3) as 0 | 1 | 2];

export function fill(pen: Pen, { width, height }: Moment, style: string | CanvasGradient): void {
	pen.fillStyle = style;
	pen.fillRect(0, 0, width, height);
}

export function disc(pen: Pen, x: number, y: number, radius: number): void {
	pen.beginPath();
	pen.arc(x, y, radius, 0, TURN);
	pen.fill();
}

/** Many at once, which takes far less than one by one: x, y, radius, x, y, radius… */
export function discs(pen: Pen, all: readonly number[]): void {
	pen.beginPath();
	for (let at = 0; at < all.length; at += 3) {
		const [x, y, radius] = [all[at]!, all[at + 1]!, all[at + 2]!];
		pen.moveTo(x + radius, y);
		pen.arc(x, y, radius, 0, TURN);
	}
	pen.fill();
}

/** A round spot that fades to nothing. */
export function glow(pen: Pen, x: number, y: number, radius: number, color: string, opacity: number): void {
	const gradient = pen.createRadialGradient(x, y, 0, x, y, radius);
	gradient.addColorStop(0, alpha(color, opacity));
	gradient.addColorStop(0.5, alpha(color, opacity * 0.45));
	gradient.addColorStop(1, alpha(color, 0));
	pen.fillStyle = gradient;
	pen.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/** `share` of the way from one color to the other. Never brighter or darker than both, which the page counts on. */
export const blend = (from: string, to: string, share: number): string =>
	laid(to, from, Math.min(1, Math.max(0, share)));

/** 0 up to `from`, 1 from `to` on, smooth between. */
export const eased = (value: number, from = 0, to = 1): number => {
	const share = Math.min(1, Math.max(0, (value - from) / (to - from)));
	return share * share * (3 - 2 * share);
};

/** From top to bottom, through all of `colors`. */
export function downward(pen: Pen, top: number, bottom: number, colors: readonly string[]): CanvasGradient {
	const gradient = pen.createLinearGradient(0, top, 0, bottom);
	colors.forEach((color, at) => {
		gradient.addColorStop(at / (colors.length - 1), color);
	});
	return gradient;
}

/** A closed shape through points: x, y, x, y… */
export function shape(pen: Pen, points: readonly number[]): void {
	pen.beginPath();
	for (let at = 0; at < points.length; at += 2) pen.lineTo(points[at]!, points[at + 1]!);
	pen.closePath();
	pen.fill();
}

type Kept = { readonly key: string; readonly picture: HTMLCanvasElement };
const KEPT = new WeakMap<object, Map<string, Kept>>();

export type Place = {
	readonly x: number;
	readonly y: number;
	/** Drawn this wide and high; else as large as it was painted. */
	readonly width?: number;
	readonly height?: number;
	readonly opacity?: number;
};

/** A part that looks the same in every moment: painted once for a canvas, then only laid down. `paint` has it at 0, 0. */
export function stamp(
	pen: Pen,
	moment: Moment,
	name: string,
	[across, down]: readonly [number, number],
	paint: (pen: Pen) => void,
	{ x, y, width = across, height = down, opacity = 1 }: Place = { x: 0, y: 0 },
): void {
	if (opacity <= 0) return;
	pen.globalAlpha = Math.min(1, opacity);
	if (typeof document === "undefined") paint(pen);
	else {
		const { a, b } = pen.getTransform();
		const scale = Math.round(Math.hypot(a, b) * 1000) / 1000;
		const { ground, inks, shine, warm, deep } = moment.palette;
		const key = [scale, across, down, moment.density, moment.seed, ground, ...inks, shine, warm, deep].join();
		const all = KEPT.get(pen.canvas) ?? new Map<string, Kept>();
		KEPT.set(pen.canvas, all);
		let kept = all.get(name);
		if (kept?.key !== key) {
			const picture = kept?.picture ?? document.createElement("canvas");
			picture.width = Math.max(1, Math.ceil(across * scale));
			picture.height = Math.max(1, Math.ceil(down * scale));
			const own = picture.getContext("2d")!;
			own.setTransform(picture.width / across, 0, 0, picture.height / down, 0, 0);
			paint(own);
			kept = { key, picture };
			all.set(name, kept);
		}
		pen.drawImage(kept.picture, x, y, width, height);
	}
	pen.globalAlpha = 1;
}
