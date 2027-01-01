import { defineFacet } from "@earendil-works/pi-roam/v1";
import { PageHeadScripts, serveSelections } from "@earendil-works/pi-roam/v1/server";
import { Preferences } from "@earendil-works/pi-roam/v1/server/preferences";
import { SidebarArrangement } from "./arrangement.ts";
import { script } from "./page-css.ts";
import { PersonShown, SidebarGroups } from "./preference.ts";
import { RecentChats } from "./recent.ts";

export default defineFacet((host, self) => {
	self.contribute(Preferences, [PersonShown, SidebarGroups, SidebarArrangement]);
	serveSelections(host, [RecentChats]);
	self.contribute(PageHeadScripts, { source: script, when: "always" });
});
