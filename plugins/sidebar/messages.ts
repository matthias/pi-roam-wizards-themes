// What the plugin says, in the languages of Pi Roam.

import { sidebarPlugin } from "./plugin.ts";

export const messages = sidebarPlugin.messages({
	en: {
		personShown: "Your menu at the top",
		person: (name: string) => `${name}: your menu`,
		mySettings: "Your settings",
		signOut: "Sign out",
		sidebar: "Sidebar",
		groups: "Groups that fold",
		group_pinned: "Pinned",
		group_projects: "Projects",
		group_more: "More",
		names: "Show names",
		things: "Things",
		things_none: "None",
		things_content: "Contents",
		things_all: "All",
		all: "All sidebar settings",
	},
	de: {
		personShown: "Dein Menü oben",
		person: (name: string) => `${name}: dein Menü`,
		mySettings: "Deine Einstellungen",
		signOut: "Abmelden",
		sidebar: "Seitenleiste",
		groups: "Einklappbare Gruppen",
		group_pinned: "Angeheftet",
		group_projects: "Projekte",
		group_more: "Mehr",
		names: "Beschriftung zeigen",
		things: "Dinge",
		things_none: "Keine",
		things_content: "Inhalte",
		things_all: "Alle",
		all: "Alle Seitenleisten-Einstellungen",
	},
});
