// The light or dark a person asked for. Not always what the page is in: a theme in a color of its own puts the page in the
// scheme it needs.

import { Theme as Scheme } from "@earendil-works/pi-roam/v1/web/chrome";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { useSyncExternalStore } from "react";
import { HELD_NIGHT } from "./preference.ts";

const NIGHT = "(prefers-color-scheme: dark)";
const onNight = (changed: () => void) => {
	const night = window.matchMedia(NIGHT);
	night.addEventListener("change", changed);
	const watch = new MutationObserver(changed);
	watch.observe(document.documentElement, { attributeFilter: [HELD_NIGHT] });
	return () => {
		night.removeEventListener("change", changed);
		watch.disconnect();
	};
};

/** Whether the device is dark. While the bar around the page is kept dark, what it was before. */
export function isNight(): boolean {
	const held = document.documentElement.getAttribute(HELD_NIGHT);
	return held === null ? window.matchMedia(NIGHT).matches : held === "yes";
}

export function useAskedDark(): boolean {
	const [scheme] = usePreference(Scheme);
	const isDeviceDark = useSyncExternalStore(onNight, isNight);
	return scheme === "system" ? isDeviceDark : scheme === "dark";
}
