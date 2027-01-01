// The fonts, as the menu on the sidebar offers them, and their names.

import { useMessages } from "@earendil-works/pi-roam/v1/web";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { AS_TALL, FONT_NAMES, FONTS, type FontName, PIXEL } from "./fonts.ts";
import { Choices } from "./kit/choices.tsx";
import { Style, type StyleChoice } from "./kit/look.ts";
import { messages } from "./messages.ts";
import { FontChoice } from "./preference.ts";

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
