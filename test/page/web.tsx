// A page with the classes the wizards apps have, and the values they take from a theme, written the same way.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { AddIcon, thingPage } from "@earendil-works/pi-roam/v1/web";
import { PageKind, PageView } from "./contract.ts";
import { messages } from "./messages.ts";
import "./page.css";

export default defineFacet((_host, self) => {
	thingPage(self, PageKind, {
		title: messages.message("page"),
		icon: AddIcon,
		views: [{ id: PageView, title: messages.message("page"), area: "main", component: Page, read: [] }],
	});
	self.contribute(Translations, messages.translations);
});

function Page() {
	return (
		<div className="wizards-ui wizards-app">
			<input aria-label="Name" />
		</div>
	);
}
