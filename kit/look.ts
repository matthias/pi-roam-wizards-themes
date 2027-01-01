// The look a person picked, as every plugin here reads it: the colors, the style, and the marks the page carries for them.
// Without the plugin Themes nobody has picked one, and it is Pi Roam's own.

import { obj, oneOf, str } from "@earendil-works/pi-roam/v1";
import { themesNames } from "./names.ts";
import { type OwnColors, ownSheets } from "./own.ts";
import { THEMES, type Theme, type ThemeName } from "./themes.ts";
import { isDark, PI_TOKENS, sheetsOf, type Tokens } from "./tokens.ts";

/** `pi`: Pi Roam's own colors; `own`: the person's (`Own`). */
export type Choice = "pi" | ThemeName | "own";

export const CHOICES: readonly Choice[] = ["pi", ...(Object.keys(THEMES) as ThemeName[]), "own"];

export const Look = themesNames.preference<Choice>("look", {
	version: 1,
	schema: oneOf("pi", "contrast", "cobalt", "violet", "berry", "petrol", "brick", "forest", "ocean", "own"),
	default: "pi",
});

const HEX = "^#[0-9a-f]{6}$";
const MAYBE = "^(#[0-9a-f]{6})?$";

export const Own = themesNames.preference<OwnColors>("own-colors", {
	version: 1,
	schema: obj({ main: str({ pattern: HEX }), ground: str({ pattern: MAYBE }), text: str({ pattern: MAYBE }) }),
	default: { main: "#c2410c", ground: "", text: "" },
});

/** `pi` as Pi Roam comes; `rounded`: the typefaces and round buttons of the wizards apps, the page set into the frame;
 * `pixel`: square corners, thick lines, headings in a pixel font and the rest in a fixed-width one. */
export type StyleChoice = "pi" | "rounded" | "pixel";

export const STYLES: readonly StyleChoice[] = ["pi", "rounded", "pixel"];

export const Style = themesNames.preference<StyleChoice>("style", {
	version: 1,
	schema: oneOf("pi", "rounded", "pixel"),
	default: "rounded",
});

export const STYLE_ATTRIBUTE = "data-wizards-shape";

export const ATTRIBUTE = "data-wizards-look";

/** On `<html>` while the page stands on a theme's colored ground, `deep` for the dark of it. */
export const GROUND = "data-wizards-tone";

/** On `<html>` while the bar around the page is kept dark (`host-header.ts` of Themes): whether it was night before. */
export const HELD_NIGHT = "data-wizards-held-night";

/** The color of the frame, from that of the page: in a theme, and in Pi Roam's own colors. */
export const RAIL = {
	theme: "oklab(from var(--semantic-color-background-canvas) calc(l - 0.035) a b)",
	pi: "oklch(from var(--semantic-color-background-canvas) calc(l - 0.035) 0.006 80)",
} as const;

/** The tokens a look sets for its light and its dark; `ground`: the scheme its colored page needs. */
export function lookOf(
	look: Choice,
	own: OwnColors,
): { readonly sheets: readonly [Tokens, Tokens]; readonly ground?: "light" | "dark" } {
	if (look === "pi") return { sheets: PI_TOKENS };
	if (look === "own") {
		const sheets = ownSheets(own);
		return own.ground === "" ? { sheets } : { sheets, ground: schemeOf(sheets[0]) };
	}
	const theme: Theme = THEMES[look];
	const sheets = sheetsOf(theme);
	return theme.ground === undefined ? { sheets } : { sheets, ground: schemeOf(sheets[0]) };
}

const schemeOf = (tokens: Tokens) => (isDark(tokens["semantic-color-background-canvas"]!) ? "dark" : "light");

/** With Pi Roam's own texts where the look leaves them. */
export const whole = (tokens: Tokens): Tokens => ({ ...PI_TOKENS[schemeOf(tokens) === "dark" ? 1 : 0], ...tokens });

/** The light or the dark of a look, with everything a background needs of it. */
export const wholeLook = (look: Choice, own: OwnColors, isDark: boolean): Tokens =>
	whole(lookOf(look, own).sheets[isDark ? 1 : 0]);

export const declared = (tokens: Tokens) =>
	Object.entries(tokens)
		.map(([name, value]) => `--${name}:${value};`)
		.join("");

/** One block for the light and one for the dark of a look, as the page tells them apart (`head.ts` of Themes). */
export function bySchemes(here: string, isGrounded: boolean, light: string, dark: string): string {
	if (isGrounded) return `${here}{${light}}${here}[${GROUND}="deep"]{${dark}}`;
	return `${here}{${light}}@media (prefers-color-scheme: dark){${here}:not([data-color-scheme="light"]){${dark}}}${here}[data-color-scheme="dark"]{${dark}}`;
}

/** Wins over the sheet of the themes and styles. */
export const HERE = ":root:root:root";
