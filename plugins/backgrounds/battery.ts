// Whether the computer runs on battery: what moves on the page is slower then.

/** Not in every browser. */
type Battery = EventTarget & { readonly charging: boolean };
let battery: Battery | undefined;
if (typeof navigator !== "undefined" && "getBattery" in navigator)
	void (navigator.getBattery as () => Promise<Battery>)().then(
		(found) => {
			battery = found;
		},
		() => undefined,
	);

export const isSaving = () => battery?.charging === false;
