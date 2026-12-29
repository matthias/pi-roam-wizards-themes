// Pi Roam's color tokens for a theme. They are written out as finished colors: some of Pi Roam's drawing reads a token
// as text and paints with it.

import type { Colors, Theme } from "./themes.ts";

type Oklab = readonly [lightness: number, a: number, b: number];
type Rgb = readonly [number, number, number];

const linear = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
const encoded = (value: number) => {
	const inside = Math.min(1, Math.max(0, value));
	return inside <= 0.0031308 ? inside * 12.92 : 1.055 * inside ** (1 / 2.4) - 0.055;
};

function rgbOf(hex: string): Rgb {
	const at = (from: number) => linear(Number.parseInt(hex.slice(from, from + 2), 16) / 255);
	return [at(1), at(3), at(5)];
}

function oklabOf(hex: string): Oklab {
	const [r, g, b] = rgbOf(hex);
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
	];
}

function linearOf([lightness, a, b]: Oklab): Rgb {
	const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
	return [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
	];
}

const hexOf = (color: Oklab): string => hexOfRgb(linearOf(color).map(encoded));

const isShown = (color: Oklab) => linearOf(color).every((value) => value > -0.001 && value < 1.001);

/** Of red, green and blue as sRGB writes them, 0 to 1. */
export const hexOfRgb = (rgb: readonly number[]): string =>
	`#${rgb.map((value) => pair(Math.min(1, Math.max(0, value)) * 255)).join("")}`;

const pair = (value: number) => Math.round(value).toString(16).padStart(2, "0");

/** A color a screen can't show keeps its lightness and hue and gives up chroma. */
export function hexOfOklch(lightness: number, chroma: number, hue: number): string {
	const angle = (hue / 180) * Math.PI;
	const at = (share: number): Oklab => [lightness, Math.cos(angle) * chroma * share, Math.sin(angle) * chroma * share];
	let share = 1;
	while (share > 0 && !isShown(at(share))) share -= 0.02;
	return hexOf(at(Math.max(0, share)));
}

/** Lightness, chroma and hue in degrees. */
export function oklchOf(hex: string): readonly [lightness: number, chroma: number, hue: number] {
	const [lightness, a, b] = oklabOf(hex);
	return [lightness, Math.hypot(a, b), (Math.atan2(b, a) / Math.PI) * 180];
}

/** The WCAG contrast of two colors, 1 to 21. */
export function contrast(one: string, other: string): number {
	const luminance = (hex: string) => {
		const [r, g, b] = rgbOf(hex);
		return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
	};
	const [a, b] = [luminance(one), luminance(other)];
	return Math.max(a, b) / Math.min(a, b);
}

/** `share` of the way from one color to the other. */
export function mixed(from: string, to: string, share: number): string {
	const [a, b] = [oklabOf(from), oklabOf(to)];
	const at = (index: 0 | 1 | 2) => a[index] + (b[index] - a[index]) * share;
	return hexOf([at(0), at(1), at(2)]);
}

export const lit = (color: string, by: number): string => {
	const [lightness, a, b] = oklabOf(color);
	return hexOf([Math.min(1, Math.max(0, lightness + by)), a, b]);
};

/** `color`, made darker or lighter only as far as it takes to be read on every one of `grounds`. */
export function readable(color: string, grounds: string | readonly string[], least: number): string {
	const all = typeof grounds === "string" ? [grounds] : grounds;
	const step = isDark(all[0]!) ? 0.01 : -0.01;
	let found = color;
	for (let n = 1; all.some((ground) => contrast(found, ground) < least) && n < 100; n++) found = lit(color, step * n);
	// A strong color can end before white or black does.
	const end = step > 0 ? WHITE : BLACK;
	for (let n = 1; all.some((ground) => contrast(found, ground) < least) && n <= 20; n++)
		found = mixed(color, end, n / 20);
	return found;
}

export const alpha = (color: string, share: number) => `${color}${pair(share * 255)}`;

export const WHITE = "#ffffff";
export const BLACK = "#000000";
const INK = "#14140f";
/** What text needs of its ground, and what a mark or an outline does (WCAG). */
export const TEXT = 4.5;
export const MARK = 3;
/** How much darker the sidebar is than the page, over a moving background. */
export const SIDE = -0.035;

/** Whether a page in this color takes light text. */
export const isDark = (background: string): boolean => contrast(WHITE, background) > contrast(BLACK, background);

/** The dark of a page in a color: the same hue, deeper. A bright ground goes further down and leaves its color to the
 * buttons. */
export function deepOf({ accent, background, text }: Colors): Colors {
	const deeper = (share: number) => {
		const [lightness, a, b] = oklabOf(background);
		return hexOf([lightness * share, a * share, b * share]);
	};
	return isDark(background)
		? { accent, background: deeper(0.74), text }
		: { accent: background, background: deeper(0.38), text: mixed(background, WHITE, 0.85) };
}

/** The tokens' values by name, without `--`. */
export type Tokens = Readonly<Record<string, string>>;

/** The tokens of a page in these colors. `colored`: the ground is a color itself, so what lies on it is a paler
 * one of it, and not touched by the accent. */
export function tokensOf(
	{ accent, background, text }: Colors,
	{ colored = false }: { readonly colored?: boolean } = {},
): Tokens {
	const ground = (share: number) => mixed(background, text, share);
	const tinted = (share: number) =>
		colored ? mixed(background, WHITE, isDark(background) ? share : share * 4) : mixed(background, accent, share);
	const surface = tinted(0.05);
	const secondary = tinted(0.1);
	// White on the buttons, unless their color is a light one.
	const onFill = contrast(WHITE, accent) >= MARK ? WHITE : INK;
	const fill = readable(accent, onFill, TEXT);
	const mark = readable(accent, background, MARK);
	const press = (color: string, by: number) => mixed(color, onFill === WHITE ? BLACK : WHITE, by);
	const grounds = [secondary, surface, background];
	return {
		"wizards-accent": accent,
		// The page: white, unless the ground is a color itself.
		"wizards-page": colored ? background : "initial",
		// Cards: a step from the page. In the dark the apps' own mix.
		"wizards-card": isDark(background) ? "initial" : mixed(background, WHITE, colored ? 0.45 : 0.3),
		"semantic-color-background-canvas": background,
		"semantic-color-background-surface": surface,
		"semantic-color-background-skeleton": ground(0.1),
		"semantic-color-background-activity": alpha(text, 0.04),
		"semantic-color-background-fill-ghost-hover": alpha(accent, 0.1),
		"semantic-color-background-fill-ghost-active": alpha(accent, 0.18),
		"semantic-color-background-fill-ghost-neutral-hover": alpha(text, 0.08),
		"semantic-color-background-fill-ghost-neutral-active": alpha(text, 0.14),
		"semantic-color-background-fill-primary": fill,
		"semantic-color-background-fill-primary-hover": press(fill, 0.08),
		"semantic-color-background-fill-primary-active": press(fill, 0.16),
		"semantic-color-background-fill-secondary": secondary,
		"semantic-color-background-fill-secondary-hover": tinted(0.14),
		"semantic-color-background-fill-secondary-active": tinted(0.2),
		"semantic-color-background-fill-selected": mark,
		"semantic-color-background-fill-selected-hover": press(mark, 0.08),
		"semantic-color-background-fill-selected-active": press(mark, 0.16),
		"semantic-color-border-edge": alpha(text, 0.12),
		"semantic-color-border-secondary": ground(0.14),
		"semantic-color-border-primary": readable(ground(0.45), background, MARK),
		"semantic-color-focus-ring": mark,
		"semantic-color-focus-halo": alpha(accent, 0.4),
		"semantic-color-text-primary": text,
		"semantic-color-text-secondary": readable(ground(0.62), grounds, TEXT),
		"semantic-color-text-on-primary-fill": onFill,
		"semantic-color-text-on-secondary-fill": readable(ground(0.7), grounds, TEXT),
		"semantic-color-text-link": readable(accent, grounds, TEXT),
	};
}

/** Black on white or the other way round: what other themes fill is the page here, with an outline around it. */
function outlined(colors: Colors): Tokens {
	const { accent, background, text } = colors;
	const step = (share: number) => mixed(background, text, share);
	return {
		...tokensOf(colors),
		"wizards-card": background,
		"semantic-color-background-surface": background,
		"semantic-color-background-fill-primary-hover": mixed(accent, background, 0.2),
		"semantic-color-background-fill-primary-active": mixed(accent, background, 0.3),
		"semantic-color-background-fill-secondary": background,
		"semantic-color-background-fill-secondary-hover": step(0.08),
		"semantic-color-background-fill-secondary-active": step(0.16),
		"semantic-color-background-fill-selected-hover": mixed(accent, background, 0.2),
		"semantic-color-background-fill-selected-active": mixed(accent, background, 0.3),
		"semantic-color-border-edge": step(0.45),
		"semantic-color-border-secondary": step(0.3),
		"semantic-color-border-primary": text,
		"semantic-color-text-secondary": step(0.75),
		"semantic-color-text-on-secondary-fill": text,
	};
}

/** The tokens of a theme's light and of its dark. */
export const sheetsOf = (theme: Theme): readonly [Tokens, Tokens] =>
	theme.ground === undefined
		? theme.isOutlined
			? [outlined(theme.light), outlined(theme.dark)]
			: [tokensOf(theme.light), tokensOf(theme.dark)]
		: [tokensOf(theme.ground, { colored: true }), tokensOf(deepOf(theme.ground), { colored: true })];

/** What Pi Roam's own tokens are, light and dark: while a theme is worn, the page can't be asked for them. */
export const PI_TOKENS: readonly [Tokens, Tokens] = [
	{
		"semantic-color-background-canvas": "#fcfcfc",
		"semantic-color-background-fill-primary": "#2a6581",
		"semantic-color-background-fill-secondary": "#eeeeee",
		"semantic-color-background-fill-selected": "#3380a4",
		"semantic-color-background-surface": "#f9f9f9",
		"semantic-color-border-primary": "#777777",
		"semantic-color-border-secondary": "#e2e2e2",
		"semantic-color-focus-ring": "#3380a4",
		"semantic-color-text-code": "#464646",
		"semantic-color-text-code-comment": "#5e5e5e",
		"semantic-color-text-code-function": "#795805",
		"semantic-color-text-code-keyword": "#2a6581",
		"semantic-color-text-code-number": "#2e6c4c",
		"semantic-color-text-code-punctuation": "#5e5e5e",
		"semantic-color-text-code-string": "#a42c2d",
		"semantic-color-text-code-type": "#6646a9",
		"semantic-color-text-code-variable": "#27696e",
		"semantic-color-text-information": "#2a6581",
		"semantic-color-text-link": "#2a6581",
		"semantic-color-text-message-sender-1": "#2a6581",
		"semantic-color-text-message-sender-2": "#a42c2d",
		"semantic-color-text-message-sender-3": "#2e6c4c",
		"semantic-color-text-message-sender-4": "#6646a9",
		"semantic-color-text-message-sender-5": "#27696e",
		"semantic-color-text-message-sender-6": "#795805",
		"semantic-color-text-negative": "#a42c2d",
		"semantic-color-text-on-secondary-fill": "#5e5e5e",
		"semantic-color-text-on-secondary-fill-information": "#2a6581",
		"semantic-color-text-on-secondary-fill-negative": "#a42c2d",
		"semantic-color-text-on-secondary-fill-positive": "#2e6c4c",
		"semantic-color-text-on-secondary-fill-warning": "#795805",
		"semantic-color-text-positive": "#2e6c4c",
		"semantic-color-text-primary": "#111111",
		"semantic-color-text-secondary": "#5e5e5e",
		"semantic-color-text-warning": "#795805",
	},
	{
		"semantic-color-background-canvas": "#1b1b1b",
		"semantic-color-background-fill-primary": "#2a6581",
		"semantic-color-background-fill-secondary": "#2e2e2e",
		"semantic-color-background-fill-selected": "#3380a4",
		"semantic-color-background-surface": "#161616",
		"semantic-color-border-primary": "#919191",
		"semantic-color-border-secondary": "#464646",
		"semantic-color-focus-ring": "#4c9bc1",
		"semantic-color-text-code": "#c6c7c7",
		"semantic-color-text-code-comment": "#ababab",
		"semantic-color-text-code-function": "#d6a22f",
		"semantic-color-text-code-keyword": "#78b5d4",
		"semantic-color-text-code-number": "#75be95",
		"semantic-color-text-code-punctuation": "#ababab",
		"semantic-color-text-code-string": "#e89089",
		"semantic-color-text-code-type": "#afa1dd",
		"semantic-color-text-code-variable": "#6cbac1",
		"semantic-color-text-information": "#78b5d4",
		"semantic-color-text-link": "#78b5d4",
		"semantic-color-text-message-sender-1": "#78b5d4",
		"semantic-color-text-message-sender-2": "#e89089",
		"semantic-color-text-message-sender-3": "#75be95",
		"semantic-color-text-message-sender-4": "#afa1dd",
		"semantic-color-text-message-sender-5": "#6cbac1",
		"semantic-color-text-message-sender-6": "#d6a22f",
		"semantic-color-text-negative": "#e89089",
		"semantic-color-text-on-secondary-fill": "#c6c7c7",
		"semantic-color-text-on-secondary-fill-information": "#adccdd",
		"semantic-color-text-on-secondary-fill-negative": "#e5bbb7",
		"semantic-color-text-on-secondary-fill-positive": "#a9d2ba",
		"semantic-color-text-on-secondary-fill-warning": "#eac070",
		"semantic-color-text-positive": "#75be95",
		"semantic-color-text-primary": "#f6f6f6",
		"semantic-color-text-secondary": "#ababab",
		"semantic-color-text-warning": "#d6a22f",
	},
];
