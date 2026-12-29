// A preference that changes many times a second, as under a color picker: shown at once, saved when it comes to rest.

import type { JsonValue, Preference } from "@earendil-works/pi-roam/v1";
import { useAction } from "@earendil-works/pi-roam/v1/web";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { useEffect, useEffectEvent, useState } from "react";

const REST = 200;

export function useSlowPreference<Value extends JsonValue>(
	preference: Preference<Value>,
): readonly [value: Value, set: (value: Value) => void, error: string | undefined] {
	const [saved, save] = usePreference(preference);
	const [waiting, setWaiting] = useState<Value>();
	const action = useAction();
	const keep = useEffectEvent((value: Value) => {
		void action.overlap(async (ctx) => {
			// Refused, it shows what is saved again.
			await save(value, ctx).finally(() => setWaiting((now) => (now === value ? undefined : now)));
		});
	});
	useEffect(() => {
		if (waiting === undefined) return;
		const timer = window.setTimeout(() => keep(waiting), REST);
		return () => window.clearTimeout(timer);
	}, [waiting]);
	return [waiting ?? saved, setWaiting, action.error];
}
