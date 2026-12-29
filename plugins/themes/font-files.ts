// The files of the fonts that come with the plugin. The page fetches one when something is written in it.

import barlow400 from "./fonts/barlow-400.woff2?url";
import barlow500 from "./fonts/barlow-500.woff2?url";
import barlow600 from "./fonts/barlow-600.woff2?url";
import barlow700 from "./fonts/barlow-700.woff2?url";
import departureMono from "./fonts/departure-mono.woff2?url";
import fira400 from "./fonts/fira-mono-400.woff2?url";
import fira500 from "./fonts/fira-mono-500.woff2?url";
import fira700 from "./fonts/fira-mono-700.woff2?url";
import geistMono from "./fonts/geist-mono.woff2?url";
import noto from "./fonts/noto-sans-display.woff2?url";

const FILES: readonly (readonly [family: string, weight: string, url: string])[] = [
	["Barlow", "400", barlow400],
	["Barlow", "500", barlow500],
	["Barlow", "600", barlow600],
	["Barlow", "700", barlow700],
	["Departure Mono", "400 700", departureMono],
	["Fira Mono", "400", fira400],
	["Fira Mono", "500", fira500],
	["Fira Mono", "700", fira700],
	["Geist Mono", "100 900", geistMono],
	["Noto Sans Display", "100 900", noto],
];

/** Makes them known to the page, once. */
export function offerFonts(): void {
	const there = new Set([...document.fonts].map(({ family }) => family.replaceAll('"', "")));
	for (const [family, weight, url] of FILES)
		if (!there.has(family)) document.fonts.add(new FontFace(family, `url("${url}")`, { weight, display: "swap" }));
}
