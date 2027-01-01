// One preference as radio buttons: cards with a picture each, the parts of one bar beside the title, or a list. Or as a
// switch.

import { Switch } from "@earendil-works/elanor-react";
import type { JsonValue, Preference } from "@earendil-works/pi-roam/v1";
import { CheckIcon, ErrorLine, useAction } from "@earendil-works/pi-roam/v1/web";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { type ReactNode, useId } from "react";
import styles from "./settings.module.css";

type Columns = "three" | "five" | "six";
const COLUMNS: readonly unknown[] = ["three", "five", "six"] satisfies Columns[];

type Look<Value> = {
	readonly title: string;
	readonly options: readonly Value[];
	readonly label: (value: Value) => ReactNode;
	/** With one the options are cards. */
	readonly picture?: (value: Value) => ReactNode;
	/** `three`, `five`: so many cards beside the title. `six`: below it, without it. `tiles`: small ones without the title, whose pictures say their names themselves. In a
	 * menu, without the title: `dots` and `small`, as many cards in a row as fit; `list`, a row for each. `icons`: the parts of a bar as icons, by `mark`. */
	readonly layout?: Columns | "tiles" | "dots" | "small" | "list" | "icons";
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
			// One that is not offered now counts as the first, which is none.
			chosen={look.options.includes(chosen) ? chosen : look.options[0]!}
			error={action.error}
			name={preference.name}
			onPick={(value) => void action.overlap((ctx) => set(value as Value & JsonValue, ctx))}
		/>
	);
}

export function Options<Value extends string | number>({
	title,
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
	const isBare = isList || layout === "six" || layout === "tiles" || layout === "dots" || layout === "small";
	/** Names that are not written beside their option. */
	const isUnnamed = layout !== undefined && !COLUMNS.includes(layout) && !isList;
	const isBeside = layout === "three" || layout === "five";
	const cards = layout ? `${styles.cards} ${styles[layout]}` : styles.cards;
	return (
		<div
			aria-labelledby={id}
			className={(picture || isList) && !isBeside ? styles.gallery : styles.row}
			data-preference-choice={name}
			data-wizards-layout={layout}
			role="radiogroup"
		>
			<div className={isBare ? styles.unseen : styles.title} id={id}>
				{title}
			</div>
			<div className={isList ? styles.list : picture ? cards : styles.bar}>
				{options.map((value) => (
					<label
						className={isList ? styles.line : picture ? styles.card : styles.part}
						key={value}
						title={isUnnamed && layout !== "tiles" ? String(label(value)) : undefined}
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
						{isUnnamed && layout !== "tiles" ? null : (
							<span className={isList ? styles.value : isUnnamed ? styles.mark : styles.name}>
								{isUnnamed ? null : label(value)}
								{layout === "tiles" && value === chosen ? <CheckIcon /> : null}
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

export function OnOff({
	preference,
	title,
	children,
}: {
	readonly preference: Preference<boolean>;
	readonly title: string;
	/** Below it. */
	readonly children?: ReactNode;
}) {
	const [isOn, set] = usePreference(preference);
	const action = useAction();
	const id = useId();
	return (
		<div className={`${styles.row} ${styles.onOff}`} data-preference-choice={preference.name}>
			<div className={styles.title} id={id}>
				{title}
			</div>
			<Switch.Root
				aria-labelledby={id}
				checked={isOn}
				onCheckedChange={(value) => void action.overlap((ctx) => set(value, ctx))}
			>
				<Switch.Thumb />
			</Switch.Root>
			{children}
			<ErrorLine text={action.error} />
		</div>
	);
}
