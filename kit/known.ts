// A preference while the page starts: what is saved, once it is read, and a note of it for the next page's first frame.

import type { JsonValue, Preference } from "@earendil-works/pi-roam/v1";
import { MyPreferences, readPreferenceValue } from "@earendil-works/pi-roam/v1/preferences";
import { useHeld } from "@earendil-works/pi-roam/v1/web";
import { useMemo } from "react";

const CURRENT = ["current"] as const;

/** `undefined` until it is read. */
export function useKnown<Value extends JsonValue>(preference: Preference<Value>): Value | undefined {
	const hold = useHeld(MyPreferences, { key: preference.name }, CURRENT);
	const current = hold.kind === "ready" ? hold.held.data.current : undefined;
	return useMemo(
		() => (current === undefined ? undefined : readPreferenceValue(preference, current)),
		[preference, current],
	);
}

export function remember(key: string, value: string): void {
	try {
		localStorage.setItem(key, value);
	} catch {
		// No storage here: the next page starts as Pi Roam comes.
	}
}
