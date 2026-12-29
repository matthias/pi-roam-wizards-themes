import { editor, viewer } from "@earendil-works/pi-roam/v1";
import { messages } from "./messages.ts";
import { pagePlugin } from "./plugin.ts";

export const PageView = pagePlugin.view("page");

export const PageKind = pagePlugin.thing("page", {
	version: 1,
	make: { atLeast: editor },
	state: {},
	methods: {},
	ticks: { read: { label: messages.message("read"), gives: [], atLeast: viewer } },
});
