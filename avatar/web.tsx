// The figure a person made of themselves: at the top of the sidebar, where the plugin Sidebar has a place for it, and on
// their Profile page, where they change it.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { useMessages } from "@earendil-works/pi-roam/v1/web";
import { MeModalRoute } from "@earendil-works/pi-roam/v1/web/chrome";
import { openModalRoute } from "@earendil-works/pi-roam/v1/web/kit";
import { profileRow } from "@earendil-works/pi-roam/v1/web/preferences";
import styles from "./avatar.module.css";
import { AvatarRow, askForAvatar } from "./editor.tsx";
import { Figure } from "./figure-view.tsx";
import { useKnown } from "../kit/known.ts";
import { PersonFace, PersonRows } from "../kit/places.ts";
import settings from "../kit/settings.module.css";
import { messages } from "./messages.ts";
import { avatarPlugin } from "./plugin.ts";
import { MyAvatar } from "./preference.ts";

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	self.contribute(PersonFace, Face);
	self.contribute(PersonRows, [
		{ part: avatarPlugin.id("change"), slot: "settings", order: 10, component: ChangeAvatar },
	]);
	profileRow(self, { slot: "profile", part: avatarPlugin.id("avatar"), component: AvatarRow });
});

function Face() {
	const avatar = useKnown(MyAvatar);
	return avatar ? <Figure avatar={avatar} className={styles.tile} follows size={1} view="head" /> : null;
}

function ChangeAvatar({ onLeave }: { readonly onLeave: () => void }) {
	const { t } = useMessages(messages);
	const go = () => {
		onLeave();
		askForAvatar();
		openModalRoute(MeModalRoute, ["profile"]);
	};
	return (
		<div className={settings.rows}>
			<button className={settings.entry} data-wizards-pick="avatar" onClick={go} type="button">
				{t("avatarChange")}
			</button>
		</div>
	);
}
