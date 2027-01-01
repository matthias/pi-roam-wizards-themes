// What a person can choose about the background.

import {
	arr,
	bool,
	checkValue,
	int,
	type JsonValue,
	num,
	obj,
	oneOf,
	opt,
	type Schema,
	str,
	unknown,
} from "@earendil-works/pi-roam/v1";
import { LONGEST_NAME, MOST_BACKGROUNDS, MOST_SEED, type OwnBackground } from "./backgrounds.ts";
import { type CitySettings, NO_CHOICE, NOW } from "./city/spot.ts";
import type { Through } from "./glass.ts";
import { themesNames } from "../kit/names.ts";
import { SCENE_NAMES } from "./scenes.ts";

const HEX = "^#[0-9a-f]{6}$";

export const OFF = "off";

/** Off, a background that comes with the plugin by its name, or a person's own by its id. */
export const Background = themesNames.preference<string>("background", {
	version: 1,
	schema: str({ min: 1, max: 64 }),
	default: OFF,
});

const share = int({ min: 0, max: 100 });

const CitySchema = obj({ place: str({ max: 64 }), hour: num({ min: NOW, max: 24 }) });

/** The place and the time of the background City. Where a person is, is not in it (`spot.ts`). */
export const CityChoice = themesNames.preference<CitySettings>("city", {
	version: 1,
	schema: CitySchema,
	default: NO_CHOICE,
});

const OwnBackgroundSchema = obj({
	id: str({ min: 1, max: 64 }),
	name: str({ min: 1, max: LONGEST_NAME }),
	scene: oneOf(...SCENE_NAMES),
	colors: arr(str({ pattern: HEX }), { max: 3 }),
	speed: share,
	density: share,
	strength: share,
	seed: int({ min: 0, max: MOST_SEED }),
	city: opt(CitySchema),
});

/** Any list: Pi Roam reads a preference whole or not at all, and one entry it can't read must not take the others with
 * it. Read them with `readableBackgrounds`. */
export const OwnBackgrounds = themesNames.preference<JsonValue[]>("own-backgrounds", {
	version: 1,
	schema: arr(unknown(), { max: MOST_BACKGROUNDS }) as Schema<JsonValue[]>,
	default: [],
});

/** The backgrounds in what is saved, without those that are none. */
export const readableBackgrounds = (saved: readonly JsonValue[]): OwnBackground[] =>
	saved.filter((one): one is OwnBackground => checkValue(OwnBackgroundSchema, one) === undefined);

/** How much of the background shows through the page. */
export const ShowThrough = themesNames.preference<Through>("show-through", {
	version: 1,
	schema: oneOf("low", "medium", "high"),
	default: "medium",
});

/** Whether the field a message is written in gets what fits the background (`seasons/match.ts`). */
export const MessageField = themesNames.preference<boolean>("message-field", {
	version: 1,
	schema: bool(),
	default: true,
});

/** The section of the settings, as in `?modal=pi.chrome.me/wizards-backgrounds`. */
export const SECTION = "wizards-backgrounds";
/** The place where a background is made: `?modal=pi.chrome.me/wizards-backgrounds/make`. */
export const MAKE = "make";
/** The piece that shows the backgrounds, further down on the page of Themes. */
export const PLACE = "background";
