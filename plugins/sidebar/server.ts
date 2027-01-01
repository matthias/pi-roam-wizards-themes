import { defineFacet } from "@earendil-works/pi-roam/v1";
import { PageHeadScripts } from "@earendil-works/pi-roam/v1/server";
import { Preferences } from "@earendil-works/pi-roam/v1/server/preferences";
import { script } from "./page-css.ts";
import { PersonShown, SidebarGroups } from "./preference.ts";

export default defineFacet((_host, self) => {
	self.contribute(Preferences, [PersonShown, SidebarGroups]);
	self.contribute(PageHeadScripts, { source: script, when: "always" });
});
