// The font and its size, as the menu on the sidebar offers them, and the names of the fonts.

import { IconButton } from "@earendil-works/elanor-react";
import { ErrorLine, useAction, useMessages } from "@earendil-works/pi-roam/v1/web";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { useId } from "react";
import { Choices } from "./choices.tsx";
import { AS_TALL, FONT_NAMES, FONTS, type FontName, PIXEL, SIZES } from "./fonts.ts";
import { Minus, Plus } from "./icons.tsx";
import { messages } from "./messages.ts";
import { FontChoice, FontSize, Style, type StyleChoice } from "./preference.ts";
import styles from "./settings.module.css";

/** The fonts each style brings. */
const OF_STYLE: Readonly<Record<StyleChoice, { readonly text: string; readonly heading: string }>> = {
	pi: { text: '"Niphra Sans", sans-serif', heading: '"Niphra Sans", sans-serif' },
	rounded: FONTS.geist,
	pixel: PIXEL,
};

export const facesOf = (font: FontName, style: StyleChoice) => (font === "style" ? OF_STYLE[style] : FONTS[font]);

export function useFontName(): (font: FontName) => string {
	const { t } = useMessages(messages);
	return (font) => (font === "style" ? t("fontStyle") : (FONTS[font].title ?? t("fontSystem")));
}

/** Every font by its name, written in it. */
export function FontList() {
	const { t } = useMessages(messages);
	const nameOf = useFontName();
	const [style] = usePreference(Style);
	return (
		<Choices
			label={(value) => (
				<span style={{ fontFamily: facesOf(value, style).heading, fontSizeAdjust: AS_TALL }}>{nameOf(value)}</span>
			)}
			layout="list"
			options={FONT_NAMES}
			preference={FontChoice}
			title={t("font")}
		/>
	);
}

/** One step smaller or larger. */
export function SizeStepper() {
	const { t } = useMessages(messages);
	const id = useId();
	const action = useAction();
	const [chosen, set] = usePreference(FontSize);
	const at = SIZES.indexOf(chosen);
	const step = (by: 1 | -1) => {
		const next = SIZES[at + by];
		return (
			<IconButton
				aria-label={t(by === 1 ? "larger" : "smaller")}
				data-font-step={by}
				density="default"
				disabled={next === undefined}
				focusableWhenDisabled
				hierarchy="tertiary"
				onClick={() => {
					if (next !== undefined) void action.overlap((ctx) => set(next, ctx));
				}}
			>
				{by === 1 ? <Plus aria-hidden="true" size={16} /> : <Minus aria-hidden="true" size={16} />}
			</IconButton>
		);
	};
	return (
		<fieldset aria-labelledby={id} className={styles.row}>
			<div className={styles.title} id={id}>
				{t("fontSize")}
			</div>
			<div className={styles.stepper}>
				{step(-1)}
				<output>{chosen} %</output>
				{step(1)}
			</div>
			<ErrorLine text={action.error} />
		</fieldset>
	);
}
