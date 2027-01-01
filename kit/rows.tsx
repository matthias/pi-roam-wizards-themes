// The parts a page of settings is made of, as Pi Roam's own: groups of rows under a small heading, and a row that says
// what is chosen and opens all there is to choose from.

import { KeyboardArrowDownIcon } from "@earendil-works/pi-roam/v1/web";
import { type ReactNode, useId, useState } from "react";
import styles from "./settings.module.css";

export function Group({ title, children }: { readonly title: string; readonly children: ReactNode }) {
	const id = useId();
	return (
		<section aria-labelledby={id} className={styles.group}>
			<h3 className={styles.heading} id={id}>
				{title}
			</h3>
			{children}
		</section>
	);
}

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
	const [isOpen, setOpen] = useState(isOpenFirst);
	const id = useId();
	return (
		<div className={styles.foldRow}>
			<button
				aria-controls={isOpen ? id : undefined}
				aria-expanded={isOpen}
				className={styles.fold}
				data-wizards-open={piece}
				onClick={() => setOpen(!isOpen)}
				type="button"
			>
				{title}
				<span className={styles.now}>
					{picture}
					<span>{value}</span>
					<KeyboardArrowDownIcon />
				</span>
			</button>
			{isOpen ? (
				<div className={styles.unfolded} id={id}>
					{children}
				</div>
			) : null}
		</div>
	);
}
