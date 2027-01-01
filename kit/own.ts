// A theme of a person's own: the main color they pick, and a background if they want one. Whatever they pick, text on it
// can be read.

import type { Colors, Theme } from "./themes.ts";
import {
	BLACK,
	contrast,
	deepOf,
	hexOfOklch,
	isDark,
	lit,
	mixed,
	oklchOf,
	PI_TOKENS,
	readable,
	SIDE,
	TEXT,
	type Tokens,
	tokensOf,
	WHITE,
} from "./tokens.ts";

export type OwnColors = {
	readonly main: string;
	/** Empty: a light and a dark page in a tint of the main color. */
	readonly ground: string;
	/** Empty: near black or near white. */
	readonly text: string;
};

/** A button can be told from the page, though its text is what has to be read. */
const SEEN = 1.25;

export function ownTheme({ main, ground, text }: OwnColors): Theme {
	if (ground !== "") {
		const page = settled(main, ground);
		return { ground: { ...page, text: worded(text, page) } };
	}
	const [, chroma, hue] = oklchOf(main);
	const page = (lightness: number, tint: number, ink: number): Colors => {
		const background = hexOfOklch(lightness, Math.min(chroma * 0.15, tint), hue);
		const colors = {
			accent: readable(main, background, SEEN),
			background,
			text: hexOfOklch(ink, Math.min(chroma, 0.02), hue),
		};
		return { ...colors, text: worded(text, colors) };
	};
	return { light: page(0.965, 0.012, 0.23), dark: page(0.2, 0.02, 0.95) };
}

/** The text in the color a person picked, as far as it can be read on the page. */
function worded(text: string, { background, text: plain }: Colors): string {
	if (text === "") return plain;
	const side = lit(background, SIDE);
	return readable(text, [background, mixed(background, WHITE, 0.2), side, mixed(side, plain, 0.08)], TEXT + 1);
}

/** A page in `ground`, or in the nearest tone of it on which text can be read, also on its fields, its sidebar and a row
 * under the pointer. */
function settled(main: string, ground: string): Colors {
	const dark = isDark(ground);
	let background = ground;
	for (let n = 0; n < 60; n++) {
		const text = mixed(background, dark ? WHITE : BLACK, 0.92);
		const side = lit(background, SIDE);
		const grounds = [mixed(background, WHITE, dark ? 0.2 : 0), side, mixed(side, text, 0.08)];
		if (grounds.every((one) => contrast(text, one) >= TEXT + 1))
			return { accent: readable(main, background, SEEN), background, text };
		background = lit(background, dark ? -0.01 : 0.01);
	}
	return { accent: main, background, text: dark ? WHITE : BLACK };
}

/** The apps make their buttons from the accent, darker in the light and lighter in the dark, with text of the opposite. */
function appAccent(accent: string, dark: boolean): string {
	const text = dark ? "#0d0d0d" : "#fcfcfc";
	const by = dark ? 0.08 : -0.08;
	let found = accent;
	for (let n = 1; contrast(lit(found, by), text) < TEXT + 0.2 && n < 100; n++)
		found = lit(accent, (dark ? 0.01 : -0.01) * n);
	return found;
}

/** Pi Roam's texts in colors of their own (code, errors, names), as they can be read on the pages of `tokens`. */
function texts(tokens: Tokens): Tokens {
	const grounds = ["canvas", "surface", "fill-secondary"].map((name) => tokens[`semantic-color-background-${name}`]!);
	const ofPi = PI_TOKENS[isDark(grounds[0]!) ? 1 : 0];
	return Object.fromEntries(
		Object.entries(ofPi)
			.filter(([name]) => name.startsWith("semantic-color-text-") && !(name in tokens))
			.map(([name, color]) => [name, readable(color, grounds, TEXT)]),
	);
}

/** The tokens of the light and of the dark of it. */
export function ownSheets(colors: OwnColors): readonly [Tokens, Tokens] {
	const theme = ownTheme(colors);
	const sheets =
		theme.ground === undefined
			? [tokensOf(theme.light), tokensOf(theme.dark)]
			: [theme.ground, deepOwn(colors, theme.ground)].map((page) => tokensOf(page, { colored: true }));
	const [day, night] = sheets.map((tokens) => ({
		...texts(tokens),
		...tokens,
		"wizards-accent": appAccent(tokens["wizards-accent"]!, isDark(tokens["semantic-color-background-canvas"]!)),
	}));
	return [day!, night!];
}

/** Unlike in a theme the buttons keep the color a person picked for them. */
function deepOwn({ main, text }: OwnColors, ground: Colors): Colors {
	const deep = deepOf(ground);
	return { ...deep, accent: readable(main, deep.background, SEEN), text: worded(text, deep) };
}
