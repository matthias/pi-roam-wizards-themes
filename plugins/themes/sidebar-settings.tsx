// The section of a person's settings for the sidebar.

import { LayersIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import { OnOff } from "./choices.tsx";
import { messages } from "./messages.ts";
import { SidebarGroups } from "./preference.ts";
import styles from "./settings.module.css";

export function SidebarSection() {
	const { t } = useMessages(messages);
	return (
		<div className={styles.section}>
			<OnOff icon={<LayersIcon />} preference={SidebarGroups} title={t("groups")} />
		</div>
	);
}
