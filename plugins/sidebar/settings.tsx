// The section of a person's settings for the sidebar.

import { LayersIcon, PersonIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import { OnOff } from "./kit/choices.tsx";
import styles from "./kit/settings.module.css";
import { messages } from "./messages.ts";
import { PersonShown, SidebarGroups } from "./preference.ts";

export function SidebarSection() {
	const { t } = useMessages(messages);
	return (
		<div className={styles.section}>
			<OnOff icon={<PersonIcon />} preference={PersonShown} title={t("personShown")} />
			<OnOff icon={<LayersIcon />} preference={SidebarGroups} title={t("groups")} />
		</div>
	);
}
