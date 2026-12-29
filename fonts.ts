// The fonts a person can choose from: what each sets, and which files it comes in.

/** `style`: the one the style brings. */
export const FONT_NAMES = [
	"style",
	"system",
	"geist",
	"barlow",
	"noto-sans-display",
	"geist-mono",
	"fira-mono",
	"departure-mono",
] as const;
export type FontName = (typeof FONT_NAMES)[number];

const SYSTEM = 'system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const SYSTEM_MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace';
const GEIST_MONO = `"Geist Mono", ${SYSTEM_MONO}`;
const DEPARTURE_MONO = `"Departure Mono", ${SYSTEM_MONO}`;

export type Font = {
	/** Its own name, in every language; none: a word of ours. */
	readonly title?: string;
	readonly category: "sans" | "mono" | "pixel" | "system";
	readonly text: string;
	readonly heading: string;
	readonly code: string;
};

const one = (title: string, category: "sans" | "mono" | "pixel", code: string): Font => {
	const text = `"${title}", ${category === "sans" ? SYSTEM : SYSTEM_MONO}`;
	return { title, category, text, heading: text, code };
};

export const FONTS: Readonly<Record<Exclude<FontName, "style">, Font>> = {
	system: { category: "system", text: SYSTEM, heading: SYSTEM, code: SYSTEM_MONO },
	geist: { ...one("Geist", "sans", GEIST_MONO), heading: `"Space Grotesk", ${SYSTEM}` },
	barlow: one("Barlow", "sans", GEIST_MONO),
	"noto-sans-display": one("Noto Sans Display", "sans", GEIST_MONO),
	"geist-mono": one("Geist Mono", "mono", GEIST_MONO),
	"fira-mono": one("Fira Mono", "mono", `"Fira Mono", ${SYSTEM_MONO}`),
	"departure-mono": one("Departure Mono", "pixel", DEPARTURE_MONO),
};

/** What the pixel style writes in. */
export const PIXEL = { text: GEIST_MONO, heading: DEPARTURE_MONO, code: GEIST_MONO } as const;

/** In percent of the page's own. */
export const SIZES = [80, 90, 100, 110, 125] as const;
export type Size = (typeof SIZES)[number];

/** How tall Pi Roam's own font draws its small letters, as a share of the font size. At this `font-size-adjust` the others
 * look as large as it does; no line gets another height. */
export const AS_TALL = 0.506;

/** For all of the page under `here`. On every element, as each `font: …` sets it back. */
export const asTall = (here: string): string =>
	`${here}, ${here} *, ${here} ::before, ${here} ::after, ${here} ::placeholder { font-size-adjust: ${AS_TALL}; }`;

export type Faces = Pick<Font, "text" | "heading" | "code">;

/** The declarations that write Pi Roam in these fonts. Without `heading` the headings stay as the style has them. */
export const pageFonts = ({ text, heading, code }: Omit<Faces, "heading"> & { readonly heading?: string }): string =>
	[
		`--primitive-font-family-sans-serif: ${text};`,
		"--semantic-font-family-prose: var(--primitive-font-family-sans-serif);",
		"--semantic-font-family-ui: var(--primitive-font-family-sans-serif);",
		`--primitive-font-family-mono: ${code};`,
		...(heading === undefined ? [] : [`--wizards-font-heading: ${heading};`, HEADINGS]),
	].join("");

/** The same for the apps. */
export const appFonts = ({ text, heading, code }: Omit<Faces, "heading"> & { readonly heading?: string }): string =>
	`--f-ui: ${text};--f-mono: ${code};${heading === undefined ? "" : `--f-display: ${heading};`}`;

export const HEADINGS = [1, 2, 3, 4, 5, 6]
	.map((level) => `--semantic-typography-heading-app-${level}-font-family: var(--wizards-font-heading);`)
	.join("");
