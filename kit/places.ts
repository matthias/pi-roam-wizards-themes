// Where the plugins here meet on the page. Each place belongs to one of them and is found by its name, so the others put
// something there without needing it: where the owner isn't installed, nothing is drawn.

import { plugin } from "@earendil-works/pi-roam/v1";
import type { PreferenceSectionProps } from "@earendil-works/pi-roam/v1/web/preferences";
import type { ComponentType } from "react";

/** A row of a menu that opens a choice. */
export type MenuRow = {
	readonly piece: string;
	readonly order: number;
	/** The row. `onShow`: there is no room beside the menu, so the menu shows `instead` in its place. */
	readonly component: ComponentType<{ readonly onLeave: () => void; readonly onShow?: (() => void) | undefined }>;
	readonly instead: ComponentType<{ readonly onLeave: () => void; readonly onBack: () => void }>;
};
/** In the choices of Themes. Style has 10, the font 30. */
export const ThemeRows = plugin("wizards.themes").registry<readonly MenuRow[], readonly MenuRow[]>("menu-rows", {
	version: 1,
});

/** In the menu on an empty part of the sidebar, below what is about the sidebar itself. */
export const BarRows = plugin("wizards.sidebar").registry<readonly MenuRow[], readonly MenuRow[]>("bar-rows", {
	version: 1,
});

/** The page of Themes in a person's settings, as its address names it. */
export const THEMES_PAGE = "wizards-themes";

/** Rows on that page, below the colors. */
export type ThemePart = {
	readonly part: string;
	readonly order: number;
	readonly component: ComponentType<PreferenceSectionProps>;
};
export const ThemeParts = plugin("wizards.themes").registry<readonly ThemePart[], readonly ThemePart[]>("page-parts", {
	version: 1,
});

/** Rows in the menu of the person at the top of the sidebar: `top`, or beside the way to their settings. */
export type PersonRow = {
	readonly part: string;
	readonly slot: "top" | "settings";
	readonly order: number;
	readonly component: ComponentType<{ readonly onLeave: () => void }>;
};
export const PersonRows = plugin("wizards.sidebar").registry<readonly PersonRow[], readonly PersonRow[]>(
	"person-rows",
	{ version: 1 },
);

/** What the person looks like there, in place of the first letter of their name. 40 pixels wide and high. */
export const PersonFace = plugin("wizards.sidebar").registry<ComponentType, ComponentType | undefined>("person-face", {
	version: 1,
});

/** All there are, in their order. */
export const inOrder = <One extends { readonly order: number }>(entries: readonly { value: readonly One[] }[]) =>
	entries.flatMap(({ value }) => value).sort((one, other) => one.order - other.order);

/** Pi Roam's sidebar, and the place of the person in it. */
export const SIDEBAR = "aside[data-coding-sidebar]";
export const PERSON = "[data-wizards-person]";
