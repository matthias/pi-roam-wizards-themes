// The light or dark a person asked for. Not always what the page is in: a theme in a color of its own puts the page in the
// scheme it needs.

import { Theme as Scheme } from "@earendil-works/pi-roam/v1/web/chrome";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { useSyncExternalStore } from "react";

const NIGHT = "(prefers-color-scheme: dark)";
const onNight = (changed: () => void) => {
	const night = window.matchMedia(NIGHT);
	night.addEventListener("change", changed);
	return () => night.removeEventListener("change", changed);
};

export function useAskedDark(): boolean {
	const [scheme] = usePreference(Scheme);
	const isNight = useSyncExternalStore(onNight, () => window.matchMedia(NIGHT).matches);
	return scheme === "system" ? isNight : scheme === "dark";
}
