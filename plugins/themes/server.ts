import { defineFacet } from "@earendil-works/pi-roam/v1";
import { PageHeadScripts } from "@earendil-works/pi-roam/v1/server";
import { Preferences } from "@earendil-works/pi-roam/v1/server/preferences";
import { HEAD_SCRIPT } from "./head.ts";
import {
	AvatarShown,
	Background,
	CityChoice,
	FontChoice,
	FontSize,
	Look,
	MessageField,
	MyAvatar,
	Own,
	OwnBackgrounds,
	ShowThrough,
	SidebarGroups,
	Style,
} from "./preference.ts";

export default defineFacet((_host, self) => {
	self.contribute(Preferences, [
		Look,
		Own,
		Style,
		FontChoice,
		FontSize,
		Background,
		CityChoice,
		OwnBackgrounds,
		ShowThrough,
		MessageField,
		MyAvatar,
		AvatarShown,
		SidebarGroups,
	]);
	self.contribute(PageHeadScripts, { source: HEAD_SCRIPT, when: "always" });
});
