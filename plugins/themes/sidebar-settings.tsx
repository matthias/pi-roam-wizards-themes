// The section of a person's settings for the sidebar: the groups that fold, and the avatar at the top of it.

import { LayersIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import type { PreferenceSectionProps } from "@earendil-works/pi-roam/v1/web/preferences";
import { AvatarSection } from "./avatar/editor.tsx";
import { OnOff } from "./choices.tsx";
import { messages } from "./messages.ts";
import { AVATAR, SidebarGroups } from "./preference.ts";
import styles from "./settings.module.css";

export function SidebarSection({ piece }: PreferenceSectionProps) {
	const { t } = useMessages(messages);
	return (
		<div className={styles.section}>
			<OnOff icon={<LayersIcon />} preference={SidebarGroups} title={t("groups")} />
			<AvatarSection isAsked={piece[0] === AVATAR} />
		</div>
	);
}
