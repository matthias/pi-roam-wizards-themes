// What a person can choose of the looks, beside the colors and the style (`kit/look.ts`), and how a page shows it: the head
// script makes one style sheet of all themes and styles, and the names on `<html>` pick from it. What is a person's own
// (colors, font, size) is a second sheet, written by the page (`sheet.ts`) and kept for the next page's first frame.

import { oneOf } from "@earendil-works/pi-roam/v1";
import { FONT_NAMES, type FontName, type Size } from "./fonts.ts";
import { THEMES_PAGE } from "./kit/places.ts";
import { themesPlugin } from "./plugin.ts";

export const FontChoice = themesPlugin.preference<FontName>("font", {
	version: 1,
	schema: oneOf(...FONT_NAMES),
	default: "style",
});

export const FontSize = themesPlugin.preference<Size>("font-size", {
	version: 1,
	schema: oneOf(80, 90, 100, 110, 125),
	default: 100,
});

/** The section of the settings, as in `?modal=pi.chrome.me/wizards-themes`. */
export const SECTION = THEMES_PAGE;

export const REMEMBERED_STYLE = themesPlugin.id("remembered-style");

/** Where the browser keeps the theme it saw last, for the next page's first frame. */
export const REMEMBERED = themesPlugin.id("remembered-look");

/** The same for the sheet of what is a person's own. */
export const REMEMBERED_SHEET = themesPlugin.id("remembered-sheet");

/** On `<html>` while a person's own colors have a ground: the scheme it needs, `light` or `dark`. */
export const OWN_GROUND = "data-wizards-own-tone";

/** Pi Roam's own preference for light and dark, in the order it is offered. */
export const SCHEMES = ["system", "light", "dark"] as const;

/** Where Pi Roam keeps the light, dark or system the person asked for (its `chrome` plugin's `remembered-theme.ts`). */
export const PI_SCHEME = "pi.chrome.remembered-theme";
