// The style sheet of what is a person's own: their colors, font and size.

import { appFonts, asTall, FONTS, type FontName, pageFonts, type Size } from "./fonts.ts";
import { ATTRIBUTE, bySchemes, type Choice, declared, HERE, lookOf, type StyleChoice } from "./kit/look.ts";
import type { OwnColors } from "./kit/own.ts";

export type Chosen = {
	readonly look: Choice;
	readonly own: OwnColors;
	readonly style: StyleChoice;
	readonly font: FontName;
	readonly size: Size;
};

/** Empty while all is as the plugin comes. */
export function sheetOf(chosen: Chosen): string {
	const { look, own, style, font, size } = chosen;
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
	return parts.join("\n");
}

export const PI_SIZE = "--wizards-pi-text-size";
