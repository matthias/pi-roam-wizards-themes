// A row of the settings that says what is chosen, as Pi Roam's own do, and opens all there is to choose from.

import { Collapsible } from "@earendil-works/elanor-react";
import { KeyboardArrowDownIcon } from "@earendil-works/pi-roam/v1/web";
import type { ReactNode } from "react";
import styles from "./settings.module.css";

export function Fold({
	piece,
	title,
	picture,
	value,
	isOpenFirst = false,
	children,
}: {
	/** Its name for the tests and for links to it. */
	readonly piece: string;
	readonly title: string;
	/** What is chosen, small. */
	readonly picture?: ReactNode;
	readonly value: string;
	readonly isOpenFirst?: boolean;
	readonly children: ReactNode;
}) {
	return (
		<Collapsible.Root className={styles.foldRow} defaultOpen={isOpenFirst}>
			<Collapsible.Trigger className={styles.fold} data-wizards-open={piece}>
				<span className={styles.title}>{title}</span>
				<span className={styles.now}>
					<span className={styles.chosen}>{value}</span>
					{picture}
					<KeyboardArrowDownIcon />
				</span>
			</Collapsible.Trigger>
			<Collapsible.Panel className={styles.panel}>
				<div className={styles.unfolded}>{children}</div>
			</Collapsible.Panel>
		</Collapsible.Root>
	);
}
