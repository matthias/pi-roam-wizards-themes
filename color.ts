// Colors as people write them: hex, rgb(), hsl() and oklch(), read into `#rrggbb`.

import { hexOfOklch, hexOfRgb } from "./tokens.ts";

const HEX = /^#?([\da-f]{3}|[\da-f]{6})$/i;
const CALL = /^(rgb|hsl|oklch)a?\(([^()]*)\)$/i;
const NUMBER = /^([+-]?(?:\d+\.?\d*|\.\d+))(%|deg|turn|rad)?$/i;

type Part = { readonly value: number; readonly unit: string };

/** The color as `#rrggbb`; `undefined` for a text that is none, or for one that lets something through. */
export function parseColor(text: string): string | undefined {
	const asked = text.trim();
	const digits = HEX.exec(asked)?.[1]?.toLowerCase();
	if (digits !== undefined) return `#${digits.length === 3 ? digits.replace(/./g, "$&$&") : digits}`;
	const [, name = "", inside = ""] = CALL.exec(asked) ?? [];
	const [body = "", opacity, ...more] = inside.split("/");
	const parts = body.trim().split(/\s*,\s*|\s+/);
	if (opacity !== undefined) parts.push(opacity.trim());
	const read = parts.map(partOf);
	if (more.length > 0 || read.length < 3 || read.length > 4 || read.includes(undefined)) return undefined;
	const [one, two, three, four] = read as [Part, Part, Part, Part?];
	if (four !== undefined && (shareOf(four, 1) ?? 0) < 1) return undefined;
	switch (name.toLowerCase()) {
		case "rgb":
			return ofRgb([one, two, three]);
		case "hsl":
			return ofHsl(one, two, three);
		case "oklch":
			return ofOklch(one, two, three);
		default:
			return undefined;
	}
}

function partOf(text: string): Part | undefined {
	const [, value, unit = ""] = NUMBER.exec(text) ?? [];
	return value === undefined ? undefined : { value: Number(value), unit: unit.toLowerCase() };
}

/** A percentage of `whole`, or the number itself. */
const shareOf = ({ value, unit }: Part, whole: number): number | undefined =>
	unit === "%" ? (value / 100) * whole : unit === "" ? value : undefined;

/** In degrees, 0 to 360. */
function hueOf({ value, unit }: Part): number | undefined {
	const turn = { "": 360, deg: 360, turn: 1, rad: 2 * Math.PI }[unit];
	return turn === undefined ? undefined : ((((value / turn) % 1) + 1) % 1) * 360;
}

const isWithin = (value: number | undefined, most: number): value is number =>
	value !== undefined && value >= 0 && value <= most;

function ofRgb(parts: readonly Part[]): string | undefined {
	const [r, g, b] = parts.map((part) => shareOf(part, 255));
	return isWithin(r, 255) && isWithin(g, 255) && isWithin(b, 255) ? hexOfRgb([r / 255, g / 255, b / 255]) : undefined;
}

function ofHsl(hue: Part, saturation: Part, lightness: Part): string | undefined {
	const h = hueOf(hue);
	const [s, l] = [saturation.value, lightness.value];
	const isShare = [saturation, lightness].every(({ unit }) => unit === "%" || unit === "");
	if (h === undefined || !isShare || !isWithin(s, 100) || !isWithin(l, 100)) return undefined;
	const reach = (s / 100) * Math.min(l / 100, 1 - l / 100);
	const at = (from: number) => {
		const k = (from + h / 30) % 12;
		return l / 100 - reach * Math.max(-1, Math.min(k - 3, 9 - k, 1));
	};
	return hexOfRgb([at(0), at(8), at(4)]);
}

function ofOklch(lightness: Part, chroma: Part, hue: Part): string | undefined {
	const [l, c, h] = [shareOf(lightness, 1), shareOf(chroma, 0.4), hueOf(hue)];
	return isWithin(l, 1) && isWithin(c, 1) && h !== undefined ? hexOfOklch(l, c, h) : undefined;
}
