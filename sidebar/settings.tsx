// The section of a person's settings for the sidebar.

import { useMessages } from "@earendil-works/pi-roam/v1/web";
import { OnOff } from "../kit/choices.tsx";
import styles from "../kit/settings.module.css";
import { messages } from "./messages.ts";
import { PersonShown, SidebarGroups } from "./preference.ts";

export function SidebarSection() {
	const { t } = useMessages(messages);
	return (
		<div className={styles.section}>
			<OnOff preference={PersonShown} title={t("personShown")} />
			<OnOff preference={SidebarGroups} title={t("groups")} />
		</div>
	);
}
