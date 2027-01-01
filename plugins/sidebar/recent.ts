// Every chat below the sidebar's root, the last active first: for the one list of all chats, and to have the projects
// in the order of their last chat, which Pi Roam doesn't say of a project. Served by `server.ts`, read by the page.

import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { sidebarPlugin } from "./plugin.ts";

export const RecentChats = sidebarPlugin.selection("recent-chats", {
	kinds: [SessionWorkspace],
	depth: "below",
	sort: [{ by: "touchedAt", dir: "desc" }],
});
