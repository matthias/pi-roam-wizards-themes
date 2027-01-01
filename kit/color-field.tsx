// A color to pick or to write.

import { IconButton, Input } from "@earendil-works/elanor-react";
import { CloseSmallIcon } from "@earendil-works/pi-roam/v1/web";
import { useId, useState } from "react";
import { parseColor } from "./color.ts";
import styles from "./settings.module.css";

/** What it says, in the words of the plugin it is in. */
export type ColorWords = {
	readonly pickColor: (name: string) => string;
	readonly badColor: string;
	readonly clearColor: string;
};

/** `fallback`: the color shown while there is none, with a word for it; such a field can be emptied. */
export function ColorField({
	label,
	value,
	onChange,
	fallback,
	words,
}: {
	readonly label: string;
	/** `#rrggbb`, or empty. */
	readonly value: string;
	readonly onChange: (value: string) => void;
	readonly fallback?: { readonly color: string; readonly text: string };
	readonly words: ColorWords;
}) {
	const id = useId();
	/** What is being written, until it is another color than the one it stands for. */
	const [written, setWritten] = useState<{ readonly text: string; readonly of: string }>();
	const text = written?.of === value ? written.text : value;
	const isBad = text.trim() !== "" && parseColor(text) === undefined;
	const isMissing = text.trim() === "" && fallback === undefined;
	const write = (next: string) => {
		const color = next.trim() === "" && fallback !== undefined ? "" : parseColor(next);
		setWritten({ text: next, of: color ?? value });
		if (color !== undefined && color !== value) onChange(color);
	};
	return (
		<div className={styles.field} data-color-field={label}>
			<label className={styles.fieldTitle} htmlFor={id}>
				{label}
			</label>
			<div className={styles.color}>
				<input
					aria-label={words.pickColor(label)}
					className={styles.swatch}
					onChange={({ target }) => write(target.value)}
					type="color"
					value={value === "" ? (fallback?.color ?? "#000000") : value}
				/>
				<Input
					aria-describedby={`${id}-problem`}
					aria-invalid={isBad || isMissing}
					autoCapitalize="none"
					autoComplete="off"
					id={id}
					onValueChange={write}
					placeholder={fallback?.text}
					spellCheck={false}
					value={text}
				/>
				{fallback !== undefined && text !== "" ? (
					<IconButton
						aria-label={words.clearColor}
						className={styles.clear}
						density="default"
						onClick={() => write("")}
					>
						<CloseSmallIcon />
					</IconButton>
				) : null}
			</div>
			<div aria-live="polite" className={styles.problem} id={`${id}-problem`}>
				{isBad || isMissing ? words.badColor : null}
			</div>
		</div>
	);
}
