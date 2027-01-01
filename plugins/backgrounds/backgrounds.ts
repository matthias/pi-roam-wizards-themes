// The moving backgrounds: what can be set in one, and the ones that come with the plugin. A person's own is the same
// settings under a name.

import type { CitySettings } from "./city/spot.ts";
import { SCENE_NAMES, type SceneName } from "./scenes.ts";

export type BackgroundSettings = {
	readonly scene: SceneName;
	/** Three colors; none: those of the theme. */
	readonly colors: string[];
	/** 0 to 100 each. */
	readonly speed: number;
	readonly density: number;
	readonly strength: number;
	/** Another number, another variation. */
	readonly seed: number;
	/** Of a city: its place and time. */
	readonly city?: CitySettings;
};

export type OwnBackground = BackgroundSettings & { readonly id: string; readonly name: string };

export const MOST_BACKGROUNDS = 24;
export const LONGEST_NAME = 40;

const of = (scene: SceneName, seed: number, more: Partial<BackgroundSettings> = {}): BackgroundSettings => ({
	scene,
	colors: [],
	speed: 50,
	density: 50,
	strength: 60,
	seed,
	...more,
});

/** By the name of its scene. */
export const SHIPPED: Readonly<Record<SceneName, BackgroundSettings>> = {
	sky: of("sky", 7, { strength: 100 }),
	mountains: of("mountains", 8, { strength: 100 }),
	sea: of("sea", 12, { strength: 100 }),
	reef: of("reef", 3, { strength: 100 }),
	road: of("road", 4, { strength: 100 }),
	arcade: of("arcade", 5, { strength: 100 }),
	city: of("city", 6, { strength: 100 }),
	newyear: of("newyear", 9, { strength: 100 }),
	drift: of("drift", 3, { strength: 80 }),
	lines: of("lines", 11),
	contours: of("contours", 6, { strength: 90 }),
	stars: of("stars", 5, { strength: 80 }),
	waves: of("waves", 2),
	pixels: of("pixels", 9),
	letters: of("letters", 4),
};

/** New Year is there from a week before it to a week after: 25 December to 7 January. */
export function isNewYearTime(date = new Date()): boolean {
	return date.getMonth() === 11 ? date.getDate() >= 25 : date.getMonth() === 0 && date.getDate() <= 7;
}

/** The backgrounds that can be picked on this day. */
export const offeredScenes = (date?: Date): readonly SceneName[] =>
	SCENE_NAMES.filter((name) => name !== "newyear" || isNewYearTime(date));

/** What a background of one's own can be made of: what is there all year. */
export const OWN_SCENES: readonly SceneName[] = SCENE_NAMES.filter((name) => name !== "newyear");

/** The settings behind a choice; none when it is off, or was a background that is gone. New Year stays chosen when its
 * time is over, and is back the next year. */
export function backgroundOf(
	choice: string,
	own: readonly OwnBackground[],
	city?: CitySettings,
): BackgroundSettings | undefined {
	if (choice === "newyear" && !isNewYearTime()) return undefined;
	if (choice === "city" && city !== undefined) return cityAt(city);
	return Object.hasOwn(SHIPPED, choice) ? SHIPPED[choice as SceneName] : own.find(({ id }) => id === choice);
}

const CITIES = new WeakMap<CitySettings, BackgroundSettings>();
/** The same settings for the same choice, so nothing starts anew. */
function cityAt(city: CitySettings): BackgroundSettings {
	const known = CITIES.get(city) ?? { ...SHIPPED.city, city };
	CITIES.set(city, known);
	return known;
}

/** Any seed there can be: a whole number a preference keeps as it is. */
export const MOST_SEED = 999_999;
export const newSeed = (): number => Math.floor(Math.random() * (MOST_SEED + 1));
