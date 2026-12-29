import { pagePlugin } from "./plugin.ts";

export const messages = pagePlugin.messages({
	en: { page: "Page", read: "Read" },
	de: { page: "Seite", read: "Lesen" },
});
