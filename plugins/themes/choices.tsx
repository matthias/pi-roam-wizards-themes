// One preference as radio buttons: cards with a picture each, the parts of one bar beside the title, or a list.

import type { JsonValue, Preference } from "@earendil-works/pi-roam/v1";
import { CheckIcon, ErrorLine, useAction } from "@earendil-works/pi-roam/v1/web";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { type ReactNode, useId } from "react";
import styles from "./settings.module.css";

type Look<Value> = {
	readonly title: string;
	readonly icon?: ReactNode;
	readonly options: readonly Value[];
	readonly label: (value: Value) => ReactNode;
	/** With one the options are cards. */
	readonly picture?: (value: Value) => ReactNode;
	/** `wide`: cards two in a row, whose pictures say their names themselves. In a menu, without the title: `dots` and
	 * `small`, as many cards in a row as fit; `list`, a row for each. `icons`: the parts of a bar as icons, by `mark`. */
	readonly layout?: "wide" | "dots" | "small" | "list" | "icons";
	readonly mark?: (value: Value) => ReactNode;
	/** A press on the one that is chosen, or a click on another. */
	readonly onPress?: (value: Value) => void;
	/** Below the options. */
	readonly children?: ReactNode;
};

export function Choices<Value extends string | number>({
	preference,
	...look
}: Look<Value> & { readonly preference: Preference<Value & JsonValue> }) {
	const [chosen, set] = usePreference(preference);
	const action = useAction();
	return (
		<Options
			{...look}
			chosen={chosen}
			error={action.error}
			name={preference.name}
			onPick={(value) => void action.overlap((ctx) => set(value as Value & JsonValue, ctx))}
		/>
	);
}

export function Options<Value extends string | number>({
	title,
	icon,
	options,
	label,
	picture,
	layout,
	mark,
	onPress,
	children,
	name,
	chosen,
	onPick,
	error,
}: Look<Value> & {
	readonly name: string;
	readonly chosen: Value;
	readonly onPick: (value: Value) => void;
	readonly error?: string | undefined;
}) {
	const id = useId();
	const isList = layout === "list";
	const isBare = isList || layout === "dots" || layout === "small";
	/** Names that are not written beside their option. */
	const isUnnamed = layout !== undefined && !isList;
	const cards = layout ? `${styles.cards} ${styles[layout]}` : styles.cards;
	return (
		<div
			aria-labelledby={id}
			className={picture || isList ? styles.gallery : styles.row}
			data-preference-choice={name}
			role="radiogroup"
		>
			<div className={isBare ? styles.unseen : styles.title} id={id}>
				{icon}
				{title}
			</div>
			<div className={isList ? styles.list : picture ? cards : styles.bar}>
				{options.map((value) => (
					<label
						className={isList ? styles.line : picture ? styles.card : styles.part}
						key={value}
						title={isUnnamed && layout !== "wide" ? String(label(value)) : undefined}
					>
						<input
							aria-label={isUnnamed ? String(label(value)) : undefined}
							checked={value === chosen}
							className={styles.input}
							name={id}
							onChange={() => onPick(value)}
							onClick={({ detail }) => {
								// The arrow keys click too, on their way past.
								if (detail > 0 || value === chosen) onPress?.(value);
							}}
							type="radio"
							value={value}
						/>
						{picture?.(value) ?? mark?.(value)}
						{isUnnamed && layout !== "wide" ? null : (
							<span className={isList ? styles.value : layout ? styles.mark : styles.name}>
								{layout === "wide" ? null : label(value)}
								{picture && value === chosen ? <CheckIcon /> : null}
							</span>
						)}
						{isList && value === chosen ? <CheckIcon /> : null}
					</label>
				))}
			</div>
			{children}
			<ErrorLine text={error} />
		</div>
	);
}
