// Which place and which time a city shows, from what a person chose.

import type { Spot } from "../scenes/city.ts";
import { cityNear, cityOf, cityOfZone, hoursAhead, zoneHere } from "./places.ts";

export type CitySettings = {
	/** Empty: the city of the browser's time zone. `HERE`: where the person is. Else a city by its key. */
	readonly place: string;
	/** The hour there, 0 to 24, or `NOW`. */
	readonly hour: number;
};

export const HERE = "here";
export const NOW = -1;
export const NO_CHOICE: CitySettings = { place: "", hour: NOW };

/** Where a person is stays in their browser: only `HERE` is saved with the rest. */
const KEPT_HERE = "wizards.themes.city-spot";

/** To about ten kilometers, in both directions. */
const rough = (degrees: number) => Math.round(degrees * 10) / 10;

export function keepHere(latitude: number, longitude: number): void {
	try {
		localStorage.setItem(KEPT_HERE, JSON.stringify([rough(latitude), rough(longitude)]));
	} catch {
		// No storage here: the time zone says about where it is.
	}
}

export function forgetHere(): void {
	try {
		localStorage.removeItem(KEPT_HERE);
	} catch {
		// Then there is nothing to forget.
	}
}

function keptHere(): readonly [latitude: number, longitude: number] | undefined {
	try {
		const [latitude, longitude] = JSON.parse(localStorage.getItem(KEPT_HERE) ?? "[]") as unknown[];
		return typeof latitude === "number" &&
			typeof longitude === "number" &&
			Math.abs(latitude) <= 90 &&
			Math.abs(longitude) <= 180
			? [latitude, longitude]
			: undefined;
	} catch {
		return undefined;
	}
}

export function spotFor({ place }: CitySettings): Spot {
	const zone = zoneHere();
	const here = place === HERE ? keptHere() : undefined;
	if (here !== undefined) {
		const [latitude, longitude] = here;
		return { city: cityNear(latitude, longitude), latitude, longitude, zone };
	}
	const chosen = cityOf(place);
	const city = chosen ?? cityOfZone(zone);
	const { latitude, longitude } = city;
	return { city, latitude, longitude, zone: chosen === undefined ? zone : city.zone };
}

const HOUR = 3_600_000;
/** The time to show: that of the clock, or the chosen hour of today there. */
export function timeFor({ hour }: CitySettings, { zone }: Spot, now: number): number {
	if (hour === NOW) return now;
	const ahead = hoursAhead(zone, now) * HOUR;
	return Math.floor((now + ahead) / (24 * HOUR)) * 24 * HOUR + hour * HOUR - ahead;
}
