// Which season the message field gets, from what a person chose and the background they have.

import type { BackgroundSettings } from "../backgrounds.ts";
import { NO_CHOICE, spotFor } from "../city/spot.ts";
import type { SceneName } from "../scenes.ts";

export const SEASONS = ["snow", "flowers", "water", "leaves"] as const;
export type Season = (typeof SEASONS)[number];

/** `match`: to the background. */
export const FIELD_CHOICES = ["none", "match", ...SEASONS] as const;
export type FieldChoice = (typeof FIELD_CHOICES)[number];

const OF_SCENE: Partial<Record<SceneName, Season>> = {
	mountains: "snow",
	sky: "flowers",
	sea: "water",
	reef: "water",
	waves: "water",
	road: "leaves",
};

/** Closer to the equator than this it is always summer. */
const TROPICS = 23.4;

/** The season of the year there. */
export function seasonAt(latitude: number, date: Date): Season {
	if (Math.abs(latitude) < TROPICS) return "water";
	const month = (date.getMonth() + (latitude < 0 ? 6 : 0)) % 12;
	return SEASONS[Math.floor(((month + 1) % 12) / 3) as 0 | 1 | 2 | 3];
}

/** A background without a season of its own, and none at all, get that of the year: in the city shown, or where the
 * browser's time zone is. */
export function seasonOf(
	choice: FieldChoice,
	background: BackgroundSettings | undefined,
	now = new Date(),
): Season | undefined {
	if (choice === "none") return undefined;
	if (choice !== "match") return choice;
	const own = background && OF_SCENE[background.scene];
	return own ?? seasonAt(spotFor((background?.scene === "city" && background.city) || NO_CHOICE).latitude, now);
}
