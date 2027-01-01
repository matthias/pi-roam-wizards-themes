// What the plugin says, in the languages of Pi Roam.

import { NAMES } from "./names.ts";
import { avatarPlugin } from "./plugin.ts";

export const messages = avatarPlugin.messages({
	en: {
		...NAMES.en,
		avatar: "Avatar",
		avatarChange: "Change avatar",
		avatarTurn: "Turn the figure",
		avatarAny: "Surprise me",
		head: "Head",
		clothes: "Clothes",
		extras: "Extras",
		colorOf: (trait: string) => `${trait}: color`,
	},
	de: {
		...NAMES.de,
		avatar: "Avatar",
		avatarChange: "Avatar ändern",
		avatarTurn: "Figur drehen",
		avatarAny: "Überrasch mich",
		head: "Kopf",
		clothes: "Kleidung",
		extras: "Extras",
		colorOf: (trait: string) => `${trait}: Farbe`,
	},
});
