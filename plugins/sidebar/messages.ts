// What the plugin says, in the languages of Pi Roam.

import { sidebarPlugin } from "./plugin.ts";

export const messages = sidebarPlugin.messages({
	en: {
		personShown: "Show profile at the top",
		person: (name: string) => `${name}: your menu`,
		mySettings: "Your settings",
		signOut: "Sign out",
		sidebar: "Sidebar",
		groups: "Groups that fold",
		group_pinned: "Pinned",
		group_projects: "Projects",
		group_more: "More",
		collapse: "Collapse sidebar",
		expand: "Expand sidebar",
		things: "Things",
		things_none: "None",
		things_content: "Contents",
		things_all: "All",
		all: "All sidebar settings",
	},
	de: {
		personShown: "Profil oben anzeigen",
		person: (name: string) => `${name}: dein Menü`,
		mySettings: "Deine Einstellungen",
		signOut: "Abmelden",
		sidebar: "Seitenleiste",
		groups: "Einklappbare Gruppen",
		group_pinned: "Angeheftet",
		group_projects: "Projekte",
		group_more: "Mehr",
		collapse: "Seitenleiste einklappen",
		expand: "Seitenleiste ausklappen",
		things: "Dinge",
		things_none: "Keine",
		things_content: "Inhalte",
		things_all: "Alle",
		all: "Alle Seitenleisten-Einstellungen",
	},
});
