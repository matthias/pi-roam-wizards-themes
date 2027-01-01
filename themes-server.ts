import { defineFacet } from "@earendil-works/pi-roam/v1";
import { PageHeadScripts } from "@earendil-works/pi-roam/v1/server";
import { Preferences } from "@earendil-works/pi-roam/v1/server/preferences";
import { HEAD_SCRIPT } from "./head.ts";
import { Look, Own, Style } from "./kit/look.ts";
import { FontChoice, FontSize } from "./preference.ts";

export default defineFacet((_host, self) => {
	self.contribute(Preferences, [Look, Own, Style, FontChoice, FontSize]);
	self.contribute(PageHeadScripts, { source: HEAD_SCRIPT, when: "always" });
});
