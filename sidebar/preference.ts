// What a person can choose about the sidebar.

import { bool } from "@earendil-works/pi-roam/v1";
import { themesNames } from "../kit/names.ts";

/** Whether they are at the top of the sidebar, with New and Search beside them. Named when there was only the avatar. */
export const PersonShown = themesNames.preference<boolean>("avatar-shown", {
	version: 1,
	schema: bool(),
	default: true,
});

/** Whether the sidebar has a heading over the pinned chats, the projects and the rest, each of which folds. */
export const SidebarGroups = themesNames.preference<boolean>("sidebar-groups", {
	version: 1,
	schema: bool(),
	default: true,
});

/** The section of the settings, as in `?modal=pi.chrome.me/wizards-sidebar`. */
export const SECTION = "wizards-sidebar";
