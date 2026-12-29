// The shape of the page: Pi Roam's own typefaces and corners, those of the wizards apps on all of Pi Roam, or pixels.

import { appFonts, asTall, HEADINGS, PIXEL, pageFonts } from "./fonts.ts";
import { ATTRIBUTE, STYLE_ATTRIBUTE } from "./preference.ts";

const SHAPED = `:root[${STYLE_ATTRIBUTE}="rounded"]`;
const PIXELS = `:root[${STYLE_ATTRIBUTE}="pixel"]`;
const OUTLINED = `:root[${ATTRIBUTE}="contrast"]`;
const RADIUS = "border-radius: var(--semantic-dimension-radius-full)";

/** The hard shadow of the pixels. */
const LINE = "var(--semantic-color-border-primary)";

const outline = (color: string) => `box-shadow: inset 0 0 0 1px var(--semantic-color-${color});`;

/** A page whose message field is one surface with what is around it sets `--wizards-field-edge: none` and
 * `--wizards-field: transparent` around it (`sheet.ts` has the other one).
 *
 * The rows of the sidebar are buttons too, but stay rows. The rows of a list with lines between them fill the space from
 * line to line, so their corners are square. */
export const SHAPE_CSS = `${SHAPED} {
	--wizards-font-heading: "Space Grotesk", var(--primitive-font-family-sans-serif);
	--primitive-font-family-sans-serif: "Geist", "Helvetica Neue", "Arial", sans-serif;
	--semantic-font-family-prose: var(--primitive-font-family-sans-serif);
	--semantic-font-family-ui: var(--primitive-font-family-sans-serif);
	--semantic-dimension-radius-small: 0.5rem;
	--semantic-dimension-radius-medium: 0.625rem;
	--semantic-dimension-radius-large: 0.875rem;
	${HEADINGS}
}
${asTall(SHAPED)}
${asTall(PIXELS)}
${asTall(":root .wizards-ui")}
${SHAPED} :is(button, a)[data-hierarchy]:not([data-coding-rail] *),
${SHAPED} :is(button, a)[data-icon-button],
${SHAPED} :is(button, a)[data-icon-button]::before { ${RADIUS}; }
${SHAPED} li > [class*="_rows_row"] { border-radius: 0; }
${PIXELS} {
	${pageFonts(PIXEL)}
	--semantic-dimension-radius-small: 0;
	--semantic-dimension-radius-medium: 0;
	--semantic-dimension-radius-large: 0;
	--semantic-dimension-radius-full: 0;
	--semantic-dimension-border-width-small: 2px;
	--semantic-shadow-popup: 4px 4px 0 0 ${LINE};
}
${PIXELS} :is(button, a)[data-hierarchy="primary"]:not([data-icon-button]) { box-shadow: 3px 3px 0 0 ${LINE}; }
${PIXELS} :is(button, a)[data-hierarchy="primary"]:not([data-icon-button]):active { translate: 2px 2px; box-shadow: 1px 1px 0 0 ${LINE}; }
${PIXELS} .wizards-ui { ${appFonts(PIXEL)} --radius: 0px; --radius-button: 0px; }
${PIXELS} .wizards-ui :is(button, input, textarea, [class*="rounded"], [class*="ui-card"]) { border-radius: 0; }
${OUTLINED} [data-hierarchy="secondary"] { ${outline("border-primary")} }
${OUTLINED} [data-composer-field] { box-shadow: var(--wizards-field-edge, inset 0 0 0 1px var(--semantic-color-border-primary)); }
${OUTLINED}:root:root aside[data-coding-sidebar] [data-coding-item] > div:has([data-active]):not(:has([data-coding-item])) { ${outline("border-primary")} }
${OUTLINED}[${STYLE_ATTRIBUTE}="rounded"] [data-coding-app="desktop"] > main { box-shadow: 0 0 0 1px var(--semantic-color-border-secondary); }
${OUTLINED} .wizards-ui {
	--contrast: 2;
	--border: color-mix(in oklab, var(--ink) 55%, var(--card));
	--border-soft: color-mix(in oklab, var(--ink) 30%, var(--card));
	--input: var(--border);
}
${OUTLINED} .wizards-ui [class*="ui-card"] { border-color: var(--border); }`;
