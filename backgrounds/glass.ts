// The page over a moving background: its colors as the background may show them, and how far the page lets it through.
// Everything a scene paints is one of its colors or a mix of them, so what can come to lie behind a text is known, and
// the text is made to read on the brightest and the darkest of it.

import type { BackgroundSettings } from "./backgrounds.ts";
import {
	alpha,
	BLACK,
	contrast,
	hexOfOklch,
	isDark,
	lit,
	MARK,
	mixed,
	oklchOf,
	readable,
	SIDE,
	TEXT,
	type Tokens,
	WHITE,
} from "../kit/tokens.ts";
import type { SceneName } from "./scenes.ts";

/** What a scene paints with. */
export type Palette = {
	readonly isDark: boolean;
	readonly ground: string;
	readonly inks: readonly [string, string, string];
	/** Highlights. */
	readonly shine: string;
	/** A lamp, a sail, a fish; and what stands against the light. Only the pictures have them. */
	readonly warm: string;
	readonly deep: string;
};

export const THROUGH = ["low", "medium", "high"] as const;
export type Through = (typeof THROUGH)[number];
/** How opaque the page is, 0 to 1: text comes first, the scene shows around it. More where a text needs more. */
const PAGE: Readonly<Record<Through, number>> = { low: 0.84, medium: 0.68, high: 0.5 };
/** By how much less the sidebar and the frame are. */
const FRAME_LESS = 0.08;
/** The field a message is written in. */
const FIELD = 0.94;

type Paints = readonly [string, string, string, warm: string, deep: string];

/** The pictures bring their own colors: day in the light, night in the dark. */
const PICTURES: Partial<Record<SceneName, { readonly light: Paints; readonly dark: Paints }>> = {
	sky: {
		light: ["#5fb8f5", "#8ccf5a", "#d9f3ff", "#ffc27a", "#5f9f4a"],
		dark: ["#16408a", "#12503f", "#4f86c9", "#4f86c9", "#0c1730"],
	},
	// Sky, ranges, haze.
	mountains: {
		light: ["#79baf2", "#7f9fd4", "#e4f1ff", "#ffab4d", "#4f7094"],
		dark: ["#13245c", "#34548f", "#2f9c82", "#d98a35", "#0c1730"],
	},
	// Sky, water, the light in it.
	sea: {
		light: ["#8fd0f7", "#2c9cc9", "#8fe6dc", "#ff7f5c", "#45718f"],
		dark: ["#15265e", "#0f4a6e", "#2f7f92", "#d98a35", "#081626"],
	},
	// Light from above, water, coral.
	reef: {
		light: ["#a5ecf3", "#3fb2d6", "#ff8fa3", "#ffb04f", "#3f8f86"],
		dark: ["#12527a", "#0b2a4c", "#a2508f", "#d98a35", "#061a26"],
	},
	// Sky, verge, the color of the evening.
	road: {
		light: ["#7fb2ff", "#86d08a", "#ff86a8", "#ffb347", "#5a5590"],
		dark: ["#1d1656", "#12565c", "#b43a92", "#e08a3a", "#090718"],
	},
	// Space, and the two colors of the game.
	arcade: {
		light: ["#c4cdff", "#6d8bf5", "#f77fb8", "#ff9f45", "#4a4590"],
		dark: ["#1a1450", "#2f7cc4", "#b8459a", "#e08f38", "#070616"],
	},
	// Two colors of the rockets, the sky; gold.
	newyear: {
		light: ["#f2678f", "#2aa9b5", "#a9b8f0", "#f7a03c", "#5c5f9a"],
		dark: ["#e0487f", "#2fa8a0", "#232c78", "#f0ae4a", "#060818"],
	},
};

/** It goes from day to night in light and in dark, so both have the colors of both, and the page is made for the whole of
 * it: it need not change with the hour. Day, dusk, night. */
const CITY: { readonly light: Paints; readonly dark: Paints } = {
	light: ["#6db3ee", "#f0896c", "#26386f", "#ffc56b", "#131b33"],
	dark: ["#4a83b8", "#b8604f", "#15244f", "#e8a24a", "#060a18"],
};

/** Scenes of thin parts, which need more of a color to be seen. */
const FINE: readonly string[] = ["lines", "contours", "stars", "letters"];

/** A lamp in the dark may be brighter than the rest. */
const LAMP = 0.66;

/** The least and the most light a color of a scene has. */
function limitsOf(scene: SceneName, dark: boolean): readonly [least: number, most: number] {
	if (scene === "city") return [0.1, dark ? 0.76 : 0.97];
	if (PICTURES[scene]) return dark ? [0.16, 0.6] : [0.58, 0.95];
	if (FINE.includes(scene)) return dark ? [0.62, 0.72] : [0.6, 0.72];
	return dark ? [0.3, 0.52] : [0.74, 0.9];
}

/** Light behind a light page and dark behind a dark one, as strong as asked. */
export function paletteOf({ scene, colors, strength }: BackgroundSettings, tokens: Tokens): Palette {
	const ground = tokens["semantic-color-background-canvas"]!;
	const dark = isDark(ground);
	const accent = tokens["wizards-accent"] ?? tokens["semantic-color-background-fill-selected"]!;
	const picture = (scene === "city" ? CITY : PICTURES[scene])?.[dark ? "dark" : "light"];
	const asked = colors.length === 3 ? colors : (picture ?? [accent, turned(accent, 45), turned(accent, -60)]);
	const [least, most] = limitsOf(scene, dark);
	const fitted = (color: string, highest = most) => {
		const [lightness, chroma, hue] = oklchOf(color);
		return mixed(ground, hexOfOklch(Math.min(highest, Math.max(lightness, least)), chroma, hue), strength / 100);
	};
	const [one, two, three] = asked.map((color) => fitted(color));
	return {
		isDark: dark,
		ground,
		inks: [one!, two!, three!],
		shine: !dark
			? WHITE
			: scene === "city"
				? mixed(ground, "#b4c4da", strength / 100)
				: mixed(ground, "#8fa9c9", (picture ? 0.7 : 0.55) * (strength / 100)),
		warm: picture ? fitted(picture[3], dark ? Math.max(LAMP, most) : most) : one!,
		deep: picture ? fitted(picture[4]) : ground,
	};
}

function turned(color: string, by: number): string {
	const [lightness, chroma, hue] = oklchOf(color);
	return hexOfOklch(lightness, chroma, hue + by);
}

const channels = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
const hexOf = (parts: readonly number[]) =>
	`#${parts.map((part) => Math.round(part).toString(16).padStart(2, "0")).join("")}`;

/** `over` laid on `under`, as a page does it. */
export const laid = (over: string, under: string, opacity: number): string => {
	const below = channels(under);
	return hexOf(channels(over).map((part, at) => part * opacity + below[at]! * (1 - opacity)));
};

/** What of a palette is hardest to read on. No mix of its colors is brighter than its brightest one, as light grows
 * faster than the numbers of a color do; the darkest mix can be darker than each of them, but not than the first here,
 * which has the least of every channel. */
export function edgesOf({ ground, inks, shine, warm, deep }: Palette): readonly string[] {
	const all = [...new Set([ground, ...inks, shine, warm, deep])];
	const parts = all.map(channels);
	const brightest = all.reduce((one, other) => (contrast(one, BLACK) >= contrast(other, BLACK) ? one : other));
	return [hexOf([0, 1, 2].map((at) => Math.min(...parts.map((part) => part[at]!)))), brightest];
}

/** The texts that stand on the page itself. */
const TEXTS = /^semantic-color-text-(?!on-(?:primary|inverse)-fill|on-media)/;
/** The marks and outlines there. */
const MARKS = ["semantic-color-border-primary", "semantic-color-focus-ring"];

export type Glass = {
	/** How opaque the page is, 0 to 1. */
	readonly opacity: number;
	/** The page, that of the apps, the frame around it, and a field on it. */
	readonly canvas: string;
	readonly page: string;
	readonly frame: string;
	readonly field: string;
	/** Every ground a text can come to stand on: the page over the darkest and the brightest of the scene. */
	readonly grounds: readonly string[];
	/** The texts and marks that had to change. */
	readonly tokens: Tokens;
};

/** The page of `tokens` as glass over a scene in `palette`. `tokens` has all of Pi Roam's text colors. */
export function glassOf(tokens: Tokens, palette: Palette, through: Through): Glass {
	const canvas = tokens["semantic-color-background-canvas"]!;
	const page = !palette.isDark && !tokens["wizards-page"]?.startsWith("#") ? WHITE : canvas;
	const frame = lit(canvas, SIDE);
	const field = tokens["semantic-color-background-fill-secondary"]!;
	const text = tokens["semantic-color-text-primary"]!;
	const edges = edgesOf(palette);
	const groundsAt = (panes: readonly string[], opacity: number) =>
		panes.flatMap((pane) =>
			edges.flatMap((edge) => {
				const below = laid(pane, edge, opacity);
				// Itself, under the pointer, and a field on it.
				return [below, laid(text, below, 0.08), laid(field, below, FIELD)];
			}),
		);
	/** `asked`, or as much more as a text on it needs. */
	const enough = (panes: readonly string[], asked: number) => {
		let opacity = asked;
		while (opacity < 1 && groundsAt(panes, opacity).some((ground) => contrast(text, ground) < TEXT + 1))
			opacity += 0.02;
		return Math.min(1, opacity);
	};
	const opacity = enough([canvas, page], PAGE[through]);
	const around = enough([frame], PAGE[through] - FRAME_LESS);
	const grounds = [...groundsAt([canvas, page], opacity), ...groundsAt([frame], around)];
	const changed = Object.entries(tokens).flatMap(([name, color]) => {
		const least = TEXTS.test(name) ? TEXT : MARKS.includes(name) ? MARK : undefined;
		if (least === undefined) return [];
		const found = readable(color, [canvas, ...grounds], least);
		return found === color ? [] : [[name, found] as const];
	});
	return {
		opacity,
		canvas: alpha(canvas, opacity),
		page: alpha(page, opacity),
		frame: alpha(frame, around),
		field: alpha(field, FIELD),
		grounds,
		tokens: Object.fromEntries(changed),
	};
}
