// The typefaces of the pages, those of wizards. They come with the code: Pi Roam lets a page load fonts only
// from its own address, where an app has no files.

import { GEIST, SPACE_GROTESK } from "./app-font-data.ts";

const FONTS = { Geist: GEIST, "Space Grotesk": SPACE_GROTESK };

/** Once for all apps of the page. */
export function loadFonts(): void {
	const there = new Set([...document.fonts].map(({ family }) => family.replaceAll('"', "")));
	for (const [family, data] of Object.entries(FONTS)) {
		if (there.has(family)) continue;
		const bytes = Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0));
		const font = new FontFace(family, bytes, { weight: "300 900", display: "swap" });
		document.fonts.add(font);
		void font.load();
	}
}
