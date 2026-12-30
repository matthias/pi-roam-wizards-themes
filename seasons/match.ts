// What the message field gets with which background. The others have nothing that would fit.

import type { SceneName } from "../scenes.ts";

export type Dress = "snow" | "flowers" | "water" | "leaves" | "newyear";

export const DRESS_OF: Readonly<Partial<Record<SceneName, Dress>>> = {
	mountains: "snow",
	sky: "flowers",
	sea: "water",
	reef: "water",
	waves: "water",
	road: "leaves",
	newyear: "newyear",
};
