// Which season the message field gets, from what a person chose and the background they have.

import type { BackgroundSettings } from "../backgrounds.ts";
import { NO_CHOICE, spotFor } from "../city/spot.ts";
import type { SceneName } from "../scenes.ts";

export const SEASONS = ["snow", "flowers", "water", "leaves"] as const;
export type Season = (typeof SEASONS)[number];
/** What can be on the message field: a season, or New Year. */
export const DRESSES = [...SEASONS, "newyear"] as const;
export type Dress = (typeof DRESSES)[number];

/** `match`: to the background. */
export const FIELD_CHOICES = ["none", "match", ...DRESSES] as const;
export type FieldChoice = (typeof FIELD_CHOICES)[number];

const OF_SCENE: Partial<Record<SceneName, Dress>> = {
	mountains: "snow",
	sky: "flowers",
	sea: "water",
	reef: "water",
	waves: "water",
	road: "leaves",
	newyear: "newyear",
};

/** Closer to the equator than this it is always summer. */
const TROPICS = 23.4;

/** The season of the year there. */
export function seasonAt(latitude: number, date: Date): Season {
	if (Math.abs(latitude) < TROPICS) return "water";
	const month = (date.getMonth() + (latitude < 0 ? 6 : 0)) % 12;
	return SEASONS[Math.floor(((month + 1) % 12) / 3) as 0 | 1 | 2 | 3];
}

/** The last day of the year and the first. */
const isNewYear = (date: Date) =>
	(date.getMonth() === 11 && date.getDate() === 31) || (date.getMonth() === 0 && date.getDate() === 1);

/** A background without a season of its own, and none at all, get that of the year: in the city shown, or where the
 * browser's time zone is. On New Year's Eve and the day after, all of them get New Year. */
export function seasonOf(
	choice: FieldChoice,
	background: BackgroundSettings | undefined,
	now = new Date(),
): Dress | undefined {
	if (choice === "none") return undefined;
	if (choice !== "match") return choice;
	if (isNewYear(now)) return "newyear";
	const own = background && OF_SCENE[background.scene];
	return own ?? seasonAt(spotFor((background?.scene === "city" && background.city) || NO_CHOICE).latitude, now);
}
