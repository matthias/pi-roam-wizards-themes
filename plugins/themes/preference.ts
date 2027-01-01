// What a person can choose, and how a page shows it: the head script makes one style sheet of all themes and styles, and
// the names on `<html>` pick from it. What is a person's own (colors, font, size, background) is a second sheet, written
// by the page (`sheet.ts`) and kept for the next page's first frame.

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
import { type Avatar, AvatarSchema, FIRST } from "./avatar/traits.ts";
import { LONGEST_NAME, MOST_BACKGROUNDS, MOST_SEED, type OwnBackground } from "./backgrounds.ts";
import { type CitySettings, NO_CHOICE, NOW } from "./city/spot.ts";
import { FONT_NAMES, type FontName, type Size } from "./fonts.ts";
import type { Through } from "./glass.ts";
import type { OwnColors } from "./own.ts";
import { themesPlugin } from "./plugin.ts";
import { SCENE_NAMES } from "./scenes.ts";
import { THEMES, type ThemeName } from "./themes.ts";

/** `pi`: Pi Roam's own colors; `own`: the person's (`Own`). */
export type Choice = "pi" | ThemeName | "own";

export const CHOICES: readonly Choice[] = ["pi", ...(Object.keys(THEMES) as ThemeName[]), "own"];

export const Look = themesPlugin.preference<Choice>("look", {
	version: 1,
	schema: oneOf("pi", "contrast", "cobalt", "violet", "berry", "petrol", "brick", "forest", "ocean", "own"),
	default: "pi",
});

const HEX = "^#[0-9a-f]{6}$";
const MAYBE = "^(#[0-9a-f]{6})?$";

export const Own = themesPlugin.preference<OwnColors>("own-colors", {
	version: 1,
	schema: obj({ main: str({ pattern: HEX }), ground: str({ pattern: MAYBE }), text: str({ pattern: MAYBE }) }),
	default: { main: "#c2410c", ground: "", text: "" },
});

/** `pi` as Pi Roam comes; `rounded`: the typefaces and round buttons of the wizards apps, the page set into the frame;
 * `pixel`: square corners, thick lines, headings in a pixel font and the rest in a fixed-width one. */
export type StyleChoice = "pi" | "rounded" | "pixel";

export const STYLES: readonly StyleChoice[] = ["rounded", "pi", "pixel"];

export const Style = themesPlugin.preference<StyleChoice>("style", {
	version: 1,
	schema: oneOf("pi", "rounded", "pixel"),
	default: "rounded",
});

export const FontChoice = themesPlugin.preference<FontName>("font", {
	version: 1,
	schema: oneOf(...FONT_NAMES),
	default: "style",
});

export const FontSize = themesPlugin.preference<Size>("font-size", {
	version: 1,
	schema: oneOf(80, 90, 100, 110, 125),
	default: 100,
});

export const OFF = "off";

/** Off, a background that comes with the plugin by its name, or a person's own by its id. */
export const Background = themesPlugin.preference<string>("background", {
	version: 1,
	schema: str({ min: 1, max: 64 }),
	default: OFF,
});

const share = int({ min: 0, max: 100 });

const CitySchema = obj({ place: str({ max: 64 }), hour: num({ min: NOW, max: 24 }) });

/** The place and the time of the background City. Where a person is, is not in it (`spot.ts`). */
export const CityChoice = themesPlugin.preference<CitySettings>("city", {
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
export const OwnBackgrounds = themesPlugin.preference<JsonValue[]>("own-backgrounds", {
	version: 1,
	schema: arr(unknown(), { max: MOST_BACKGROUNDS }) as Schema<JsonValue[]>,
	default: [],
});

/** The backgrounds in what is saved, without those that are none. */
export const readableBackgrounds = (saved: readonly JsonValue[]): OwnBackground[] =>
	saved.filter((one): one is OwnBackground => checkValue(OwnBackgroundSchema, one) === undefined);

/** How much of the background shows through the page. */
export const ShowThrough = themesPlugin.preference<Through>("show-through", {
	version: 1,
	schema: oneOf("low", "medium", "high"),
	default: "medium",
});

/** Whether the field a message is written in gets what fits the background (`seasons/match.ts`). */
export const MessageField = themesPlugin.preference<boolean>("message-field", {
	version: 1,
	schema: bool(),
	default: true,
});

/** The person's figure at the top of the sidebar. */
export const MyAvatar = themesPlugin.preference<Avatar>("avatar", { version: 1, schema: AvatarSchema, default: FIRST });

export const AvatarShown = themesPlugin.preference<boolean>("avatar-shown", {
	version: 1,
	schema: bool(),
	default: true,
});

/** Whether the sidebar has a heading over the pinned chats, the projects and the rest, each of which folds. */
export const SidebarGroups = themesPlugin.preference<boolean>("sidebar-groups", {
	version: 1,
	schema: bool(),
	default: true,
});

/** The sections of the settings, as in `?modal=pi.chrome.me/wizards-themes`. */
export const SECTION = "wizards-themes";
export const SIDEBAR_SECTION = "wizards-sidebar";
export const BACKGROUNDS_SECTION = "wizards-backgrounds";

/** The place where a background is made: `?modal=pi.chrome.me/wizards-backgrounds/make`. */
export const MAKE = "make";
/** The place where the avatar is changed. */
export const AVATAR = "avatar";

export const REMEMBERED_STYLE = themesPlugin.id("remembered-style");

export const STYLE_ATTRIBUTE = "data-wizards-shape";

/** Where the browser keeps the theme it saw last, for the next page's first frame. */
export const REMEMBERED = themesPlugin.id("remembered-look");

/** The same for the sheet of what is a person's own. */
export const REMEMBERED_SHEET = themesPlugin.id("remembered-sheet");

export const ATTRIBUTE = "data-wizards-look";

/** On `<html>` while the page stands on a theme's colored ground, `deep` for the dark of it. */
export const GROUND = "data-wizards-tone";

/** On `<html>` while a person's own colors have a ground: the scheme it needs, `light` or `dark`. */
export const OWN_GROUND = "data-wizards-own-tone";

/** Pi Roam's own preference for light and dark, in the order it is offered. */
export const SCHEMES = ["system", "light", "dark"] as const;

/** On `<html>` while the bar around the page is kept dark (`host-header.ts`): whether it was night before. */
export const HELD_NIGHT = "data-wizards-held-night";

/** Where Pi Roam keeps the light, dark or system the person asked for (its `chrome` plugin's `remembered-theme.ts`). */
export const PI_SCHEME = "pi.chrome.remembered-theme";
