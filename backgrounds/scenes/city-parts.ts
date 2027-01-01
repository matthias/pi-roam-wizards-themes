// What a city is painted with: materials under the light of the hour, and the few shapes all its buildings are made of.
// Lengths are in units, of which the picture is 750 high; a building stands on 0, and up is less.

import type { Palette } from "../glass.ts";
import { alpha } from "../../kit/tokens.ts";
import { blend, eased, type Pen, random, TURN } from "./kit.ts";

/** The light of a moment. */
export type Light = {
	/** Degrees the sun stands over the horizon. */
	readonly height: number;
	/** 0 at night, 1 by day. */
	readonly day: number;
	/** How low and warm the sun is, 0 to 1. */
	readonly gold: number;
	/** How far lamps are on, 0 to 1. */
	readonly lamps: number;
	/** The share of windows with light in them. */
	readonly awake: number;
	/** Where the light comes from, across: -1 left to 1 right. */
	readonly from: number;
	/** The sky: over the picture, in the middle, over the horizon. */
	readonly sky: readonly [string, string, string];
};

export type Material = "stone" | "pale" | "brick" | "tile" | "slate" | "copper" | "gold" | "glass" | "steel" | "leaf";

export type Site = {
	readonly pen: Pen;
	readonly light: Light;
	readonly palette: Palette;
	readonly seed: number;
	/** A material in this light; `shade` 0 where the light falls, 1 away from it. `flood`: lit from below at night. */
	readonly tone: (material: Material, shade: number, flood?: number) => string;
	readonly box: (x: number, y: number, wide: number, tall: number, material: Material, flood?: number) => void;
	readonly form: (points: readonly number[], material: Material, shade?: number, flood?: number) => void;
	/** A roof or spire that comes to a point. */
	readonly spire: (x: number, y: number, wide: number, tall: number, material: Material, flood?: number) => void;
	readonly dome: (x: number, y: number, wide: number, tall: number, material: Material, flood?: number) => void;
	/** Rows of windows, some with light. */
	readonly windows: (
		x: number,
		y: number,
		wide: number,
		tall: number,
		across: number,
		down: number,
		size?: readonly [number, number],
	) => void;
	/** Arched openings beside each other. */
	readonly arches: (x: number, y: number, wide: number, tall: number, count: number) => void;
	/** A red light on something high. */
	readonly beacon: (x: number, y: number) => void;
};

export function materials({ inks, warm, deep, shine }: Palette): Readonly<Record<Material, string>> {
	const [air, rose] = inks;
	return {
		stone: blend(blend(shine, warm, 0.32), deep, 0.14),
		pale: blend(shine, warm, 0.14),
		brick: blend(blend(rose, warm, 0.25), deep, 0.2),
		tile: blend(rose, deep, 0.24),
		slate: blend(blend(air, deep, 0.55), shine, 0.12),
		copper: blend(blend(air, warm, 0.36), deep, 0.18),
		gold: warm,
		glass: blend(blend(air, shine, 0.28), deep, 0.12),
		steel: blend(blend(shine, air, 0.25), deep, 0.3),
		// No mix of the others is green: its red and blue from one, its green from another.
		leaf: `#${blend(deep, warm, 0.3).slice(1, 3)}${blend(air, deep, 0.42).slice(3, 5)}${blend(deep, warm, 0.36).slice(5, 7)}`,
	};
}

/** `far`: how much of the haze lies before it, 0 to 1. */
export function siteOf(pen: Pen, light: Light, palette: Palette, seed: number, far: number): Site {
	const { inks, warm, deep, shine } = palette;
	const all = materials(palette);
	const night = blend(inks[2], deep, 0.52);
	const haze = blend(light.sky[2], light.sky[1], 0.45);
	const tone: Site["tone"] = (material, shade, flood = 0) => {
		const own = all[material];
		const lit = blend(blend(own, deep, 0.05 + shade * 0.38), warm, light.gold * 0.5 * (1 - shade));
		const dim = blend(night, own, 0.1 + 0.1 * (1 - shade));
		const under = blend(dim, blend(own, warm, 0.45), flood * light.lamps * (0.62 - shade * 0.3));
		return blend(blend(under, lit, light.day), haze, far * (0.35 + 0.65 * light.day));
	};
	/** From the lit side to the other. */
	const across = (x: number, wide: number, material: Material, flood?: number) => {
		const gradient = pen.createLinearGradient(x, 0, x + wide, 0);
		const isLeft = light.from < 0;
		const front = 0.42 * Math.abs(light.from);
		gradient.addColorStop(0, tone(material, isLeft ? 0.5 - front : 0.5 + front, flood));
		gradient.addColorStop(1, tone(material, isLeft ? 0.5 + front : 0.5 - front, flood));
		return gradient;
	};
	const site: Site = {
		pen,
		light,
		palette,
		seed,
		tone,
		box: (x, y, wide, tall, material, flood) => {
			pen.fillStyle = across(x, wide, material, flood);
			pen.fillRect(x, y - tall, wide, tall);
		},
		form: (points, material, shade = 0.4, flood) => {
			pen.fillStyle = tone(material, shade, flood);
			pen.beginPath();
			for (let at = 0; at < points.length; at += 2) pen.lineTo(points[at]!, points[at + 1]!);
			pen.closePath();
			pen.fill();
		},
		spire: (x, y, wide, tall, material, flood) => {
			const middle = x + wide / 2;
			const isLeft = light.from < 0;
			site.form([x, y, middle, y - tall, middle, y], material, isLeft ? 0.12 : 0.85, flood);
			site.form([middle - 0.3, y, middle, y - tall, x + wide, y], material, isLeft ? 0.85 : 0.12, flood);
		},
		dome: (x, y, wide, tall, material, flood) => {
			pen.fillStyle = across(x, wide, material, flood);
			pen.beginPath();
			pen.moveTo(x, y);
			pen.bezierCurveTo(x, y - tall * 0.95, x + wide * 0.3, y - tall, x + wide / 2, y - tall);
			pen.bezierCurveTo(x + wide * 0.7, y - tall, x + wide, y - tall * 0.95, x + wide, y);
			pen.fill();
		},
		windows: (x, y, wide, tall, many, down, [size, high] = [0.5, 0.52]) => {
			const [stepX, stepY] = [wide / many, tall / down];
			const pane = blend(tone("glass", 0.75), deep, 0.3 * light.day);
			for (let row = 0; row < down; row++)
				for (let at = 0; at < many; at++) {
					const own = random(seed + Math.round(x * 7), row + Math.round(-y), at);
					const isLit = own < light.awake;
					// Some lamps are warm, some cool.
					const kind = random(seed, at + Math.round(x), row + 40);
					pen.fillStyle = isLit
						? blend(blend(pane, kind > 0.8 ? shine : warm, 0.55 + kind * 0.4), haze, far * 0.5)
						: pane;
					pen.fillRect(
						x + (at + 0.5 - size / 2) * stepX,
						y - tall + (row + 0.5 - high / 2) * stepY,
						stepX * size,
						stepY * high,
					);
				}
		},
		arches: (x, y, wide, tall, count) => {
			const step = wide / count;
			pen.fillStyle = blend(tone("stone", 1), deep, 0.45);
			for (let n = 0; n < count; n++) {
				const [left, half] = [x + (n + 0.22) * step, step * 0.28];
				pen.beginPath();
				pen.moveTo(left, y);
				pen.lineTo(left, y - tall + half);
				pen.arc(left + half, y - tall + half, half, Math.PI, TURN);
				pen.lineTo(left + half * 2, y);
				pen.fill();
			}
		},
		beacon: (x, y) => {
			if (light.lamps <= 0) return;
			pen.fillStyle = alpha(inks[1], light.lamps);
			pen.fillRect(x - 1, y - 1, 2, 2);
			pen.fillStyle = alpha(inks[1], light.lamps * 0.25);
			pen.fillRect(x - 2.5, y - 2.5, 5, 5);
		},
	};
	return site;
}

/** The share of windows with light at an hour, 0 to 24: few before dawn, most in the evening. */
const AWAKE = [
	[0, 0.2],
	[1.5, 0.09],
	[4, 0.05],
	[6, 0.2],
	[7.5, 0.36],
	[9, 0.3],
	[16, 0.34],
	[18, 0.52],
	[20.5, 0.62],
	[22.5, 0.42],
	[24, 0.2],
] as const;

export function awakeAt(hour: number): number {
	const next = Math.max(
		1,
		AWAKE.findIndex(([at]) => at >= hour),
	);
	const [[from, one], [to, other]] = [AWAKE[next - 1]!, AWAKE[next]!];
	return one + (other - one) * eased((hour - from) / (to - from));
}
