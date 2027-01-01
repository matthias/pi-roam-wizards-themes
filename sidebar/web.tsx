// The person, New and Search at the top of Pi Roam's sidebar, the groups below, and the section of the settings for both.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { DockToRightIcon, pageHold } from "@earendil-works/pi-roam/v1/web";
import { CodingRailActions, CodingRailSections } from "@earendil-works/pi-roam/v1/web/coding";
import { preferenceSection } from "@earendil-works/pi-roam/v1/web/preferences";
import { ArrangingHold } from "./arranging.ts";
import { SidebarExtras } from "./extras.tsx";
import { MoveMenu } from "./group-menu.tsx";
import { GROUP_SECTIONS } from "./groups.tsx";
import { useKnown } from "../kit/known.ts";
import { Style } from "../kit/look.ts";
import { BarRows, inOrder, PersonFace, PersonRows } from "../kit/places.ts";
import { SidebarMenu } from "./menu.tsx";
import { messages } from "./messages.ts";
import { dressPage } from "./page-css.ts";
import { PersonSpot } from "./person.tsx";
import { PersonShown, SECTION } from "./preference.ts";
import { ROW_ACTIONS } from "./row-actions.ts";
import { SidebarSection } from "./settings.tsx";

export default defineFacet((host, self) => {
	dressPage();
	host.serve(BarRows, { compose: inOrder });
	host.serve(PersonRows, { compose: inOrder });
	host.serve(PersonFace, { compose: (entries) => entries[0]?.value });
	self.contribute(Translations, messages.translations);
	self.contribute(CodingRailSections, GROUP_SECTIONS);
	self.contribute(CodingRailActions, ROW_ACTIONS);
	pageHold(self, SidebarHold);
	preferenceSection(self, {
		name: SECTION,
		title: messages.message("sidebar"),
		icon: DockToRightIcon,
		component: SidebarSection,
	});
});

function SidebarHold() {
	const isShown = useKnown(PersonShown);
	const style = useKnown(Style);
	return (
		<>
			<ArrangingHold />
			<MoveMenu />
			{style === "rounded" ? <SidebarExtras /> : null}
			{isShown ? <PersonSpot /> : null}
			{isShown === undefined ? null : <SidebarMenu />}
		</>
	);
}
