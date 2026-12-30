// The style sheet of what is a person's own: their colors, font and size, and the page as glass over a moving background.

import { type BackgroundSettings, backgroundOf, type OwnBackground } from "./backgrounds.ts";
import type { CitySettings } from "./city/spot.ts";
import { appFonts, asTall, FONTS, type FontName, pageFonts, type Size } from "./fonts.ts";
import { PERSON } from "./frame.ts";
import { type Glass, glassOf, type Palette, paletteOf, type Through } from "./glass.ts";
import { type OwnColors, ownSheets } from "./own.ts";
import { ATTRIBUTE, type Choice, GROUND, STYLE_ATTRIBUTE, type StyleChoice } from "./preference.ts";
import { THEMES, type Theme } from "./themes.ts";
import { isDark, PI_TOKENS, sheetsOf, type Tokens } from "./tokens.ts";

export type Chosen = {
	readonly look: Choice;
	readonly own: OwnColors;
	readonly style: StyleChoice;
	readonly font: FontName;
	readonly size: Size;
	readonly background: string;
	readonly ownBackgrounds: readonly OwnBackground[];
	readonly city?: CitySettings;
	readonly through: Through;
};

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
const whole = (tokens: Tokens): Tokens => ({ ...PI_TOKENS[schemeOf(tokens) === "dark" ? 1 : 0], ...tokens });

/** The light or the dark of a look, with everything a background needs of it. */
export const wholeLook = (look: Choice, own: OwnColors, isDark: boolean): Tokens =>
	whole(lookOf(look, own).sheets[isDark ? 1 : 0]);

export type Scenery = {
	readonly settings: BackgroundSettings;
	readonly palettes: readonly [light: Palette, dark: Palette];
};

/** The moving background, in the light and in the dark of the look. */
export function sceneryOf({ look, own, background, ownBackgrounds, city }: Chosen): Scenery | undefined {
	const settings = backgroundOf(background, ownBackgrounds, city);
	if (settings === undefined) return undefined;
	const [light, dark] = lookOf(look, own).sheets;
	return { settings, palettes: [paletteOf(settings, whole(light)), paletteOf(settings, whole(dark))] };
}

const declared = (tokens: Tokens) =>
	Object.entries(tokens)
		.map(([name, value]) => `--${name}:${value};`)
		.join("");

/** One block for the light and one for the dark of a look, as the page tells them apart (`head.ts`). */
function bySchemes(here: string, isGrounded: boolean, light: string, dark: string): string {
	if (isGrounded) return `${here}{${light}}${here}[${GROUND}="deep"]{${dark}}`;
	return `${here}{${light}}@media (prefers-color-scheme: dark){${here}:not([data-color-scheme="light"]){${dark}}}${here}[data-color-scheme="dark"]{${dark}}`;
}

/** Wins over the sheet of the themes and styles. */
const HERE = ":root:root:root";
const DESKTOP = '[data-coding-app="desktop"]';
const PANES = `${HERE} ${DESKTOP}`;

const glassTokens = ({ tokens, canvas, page, frame, field }: Glass, palette: Palette) =>
	`${declared(tokens)}--wizards-glass:${canvas};--wizards-glass-page:${page};--wizards-glass-frame:${frame};--wizards-glass-field:${field};background:${palette.ground};`;

/** The messages of a chat. Pi Roam fades them out under a strip in the color of the page, at the top and over the
 * composer; over a background there is no such color, so they fade out themselves. */
const LIST = `${HERE} main div:has(> div > [data-transcript-to-end])`;

export const FADE_CSS = `${LIST} > :first-child {
	--fade: var(--semantic-dimension-space-padding-xxx-large);
	mask-image: linear-gradient(transparent, #000 var(--fade), #000 calc(100% - var(--fade)), transparent);
}
${LIST} > [aria-hidden="true"], ${HERE} [data-main-foot] > :has([data-coding-here], [data-subagents-bar])::before { background: none; }`;

/** There the sidebar is a sheet of its own beside the page. In the other styles the page lies on one veil, which is the
 * shadow around it: so it is laid over the sidebar and what is around both once, and not under the page. */
const ROUNDED = `${HERE}[${STYLE_ATTRIBUTE}="rounded"] ${DESKTOP}`;

/** The page's panes let the background through; what lies on them (menus, dialogs, cards) stays as it is. */
const GLASS_CSS = `${HERE} body, ${HERE} [data-frame], ${PANES}, ${HERE} .wizards-app { background: transparent; }
${HERE} [data-frame]:not(:has(${DESKTOP})) { background: var(--wizards-glass); }
${HERE} [data-frame] { overflow: clip; }
${PANES} > aside { position: relative; z-index: 1; background: transparent; }
${PANES} > main { box-shadow: 0 0 0 100vmax var(--wizards-glass-frame); }
${PANES} > main { background: var(--wizards-glass); }
${PANES} > main:has(.wizards-app) { background: var(--wizards-glass-page); }
${ROUNDED} > aside {
	margin: var(--wizards-gap) 0 var(--wizards-gap) var(--wizards-gap);
	padding-block-start: 0;
	border-radius: 0.875rem;
	background: var(--wizards-glass-frame);
}
${ROUNDED} > aside > ${PERSON} { padding-block-start: var(--semantic-dimension-space-gap-small); }
${ROUNDED} > :is(aside, main) { box-shadow: 0 0 0 1px rgb(0 0 0 / 0.04), 0 1px 3px rgb(0 0 0 / 0.06); }
${ROUNDED} > main { margin-inline-start: var(--wizards-gap); }
${ROUNDED} > [data-coding-splitter] { margin-inline-start: calc(var(--wizards-gap) / 2); margin-block: calc(var(--wizards-gap) + 0.875rem); }
${ROUNDED} > [data-coding-splitter] + main { margin-inline-start: calc(var(--wizards-gap) / 2 - 1px); }
${HERE} main main, ${HERE} main :is([data-coding-strip], [data-pane-tabs]) { background: transparent; }
${HERE} .wizards-band, ${HERE} .wizards-beside:not([data-over]) > aside:not([data-leaving]) { background: transparent; }
${HERE} .wizards-beside > aside[data-leaving] { background: var(--wizards-glass-page); backdrop-filter: blur(24px); }
${HERE} .wizards-app .bg-ground { background: transparent; }
${HERE} .wizards-app .sticky:is(.bg-ground, .from-ground) { background: var(--wizards-glass-page); backdrop-filter: blur(24px); }
${HERE} .wizards-app .sticky.from-ground { mask-image: linear-gradient(transparent, #000 1.5rem); }
${HERE} .wizards-app .from-ground.pointer-events-none { background: none; }
${FADE_CSS}
${HERE} [data-composer-field] { background: var(--wizards-field, var(--wizards-glass-field)); }`;

/** Empty while all is as the plugin comes. */
export function sheetOf(chosen: Chosen): string {
	const { look, own, style, font, size, through } = chosen;
	const { sheets, ground } = lookOf(look, own);
	const parts: string[] = [];
	if (look === "own")
		parts.push(
			bySchemes(`:root[${ATTRIBUTE}="own"]`, ground !== undefined, declared(sheets[0]), declared(sheets[1])),
		);
	if (font !== "style") {
		// The pixel style keeps its headings: they are what makes it.
		const { heading, ...text } = FONTS[font];
		const faces = style === "pixel" ? text : { ...text, heading };
		parts.push(asTall(HERE), `${HERE}{${pageFonts(faces)}}${HERE} .wizards-ui{${appFonts(faces)}}`);
	}
	if (size !== 100) {
		const times = size / 100;
		// Pi Roam's own text size (Cmd +) is written on `<html>` itself; `web.tsx` hands it on, so both count.
		parts.push(`${HERE}{font-size:calc(var(${PI_SIZE}, 100%) * ${times}) !important;}`);
		parts.push(`${HERE} .wizards-ui{--wizards-rem:${14 * times}px;}`);
		parts.push(`@media (width >= 1280px){${HERE} .wizards-ui{--wizards-rem:${16 * times}px;}}`);
	}
	const scenery = sceneryOf(chosen);
	if (scenery !== undefined) {
		const grounds = sheets.map(whole);
		const panes = grounds.map((tokens, at) => glassOf(tokens, scenery.palettes[at]!, through));
		// What the light has to change is set in the dark too, or the light's would hold there.
		const changed = [...new Set(panes.flatMap(({ tokens }) => Object.keys(tokens)))];
		const [light, dark] = panes.map((glass, at) => {
			const texts = Object.fromEntries(changed.map((name) => [name, glass.tokens[name] ?? grounds[at]![name]!]));
			return glassTokens({ ...glass, tokens: texts }, scenery.palettes[at]!);
		});
		parts.push(bySchemes(HERE, ground !== undefined, light!, dark!), GLASS_CSS);
	}
	return parts.join("\n");
}

export const PI_SIZE = "--wizards-pi-text-size";
