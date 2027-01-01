// Headings over the groups of the sidebar: Pinned, Projects and More. A click folds what is below one. They are sections
// of Pi Roam's own sidebar like any plugin's; what they fold stays Pi Roam's, only hidden by the style sheet
// (`groups-css.ts`). What is folded is kept on this device, as Pi Roam keeps its own folds.

import { KeyboardArrowDownIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { useState } from "react";
import styles from "./groups.module.css";
import { themesNames } from "./kit/names.ts";
import { messages } from "./messages.ts";
import { sidebarPlugin } from "./plugin.ts";
import { SidebarGroups } from "./preference.ts";

type Group = "pinned" | "projects" | "more";

/** Named as when it was in Themes, so what was folded stays so. */
const keyOf = (group: Group) => themesNames.id(`folded-${group}`);

function wasFolded(group: Group): boolean {
	try {
		return localStorage.getItem(keyOf(group)) !== null;
	} catch {
		return false;
	}
}

function keep(group: Group, isFolded: boolean): void {
	try {
		if (isFolded) localStorage.setItem(keyOf(group), "yes");
		else localStorage.removeItem(keyOf(group));
	} catch {
		// No storage here: the next page starts with all of them open.
	}
}

function GroupHeading({ group }: { readonly group: Group }) {
	const [isShown] = usePreference(SidebarGroups);
	const [isFolded, setFolded] = useState(() => wasFolded(group));
	const { t } = useMessages(messages);
	if (!isShown) return null;
	const turn = () => {
		keep(group, !isFolded);
		setFolded(!isFolded);
	};
	return (
		<h3 className={styles.heading}>
			<button aria-expanded={!isFolded} data-wizards-group={group} onClick={turn} type="button">
				{t(`group_${group}`)}
				<KeyboardArrowDownIcon />
			</button>
		</h3>
	);
}

/** Right above what each is for: Pi Roam has the pinned chats at 10, the projects at 50 and the archive at 90. */
const ORDERS = { pinned: 9, projects: 49, more: 51 } as const;

export const GROUP_SECTIONS = (Object.keys(ORDERS) as Group[]).map((group) => ({
	slot: "body" as const,
	part: sidebarPlugin.id(`group-${group}`),
	order: ORDERS[group],
	component: () => <GroupHeading group={group} />,
}));
