// The section of a person's settings for the themes: every theme as a small picture of the page in it, the colors of
// their own, Pi Roam's own light and dark, the style, the font and the background.

import { EditIcon, ErrorLine, LayersIcon, ShapesIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import { Theme as Scheme } from "@earendil-works/pi-roam/v1/web/chrome";
import { type PreferenceSectionProps, usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { AvatarSection } from "./avatar/editor.tsx";
import { BackgroundSection } from "./background-settings.tsx";
import { Choices, OnOff } from "./choices.tsx";
import { ColorField } from "./color-field.tsx";
import { facesOf, useFontName } from "./font-choice.tsx";
import { FONT_NAMES, FONTS, type FontName, SIZES } from "./fonts.ts";
import { ALargeSmall, Contrast } from "./icons.tsx";
import { messages } from "./messages.ts";
import {
	AVATAR,
	CHOICES,
	FontChoice,
	FontSize,
	Look,
	MAKE,
	MessageField,
	Own,
	SCHEMES,
	SidebarGroups,
	STYLES,
	Style,
	type StyleChoice,
} from "./preference.ts";
import { Preview } from "./preview.tsx";
import { useAskedDark } from "./scheme.ts";
import styles from "./settings.module.css";
import { lookOf } from "./sheet.ts";
import { useSlowPreference } from "./slow-set.ts";

export function ThemesSection({ piece, onPiece }: PreferenceSectionProps) {
	const { t } = useMessages(messages);
	const [look] = usePreference(Look);
	const [style] = usePreference(Style);
	const [own, setOwn, problem] = useSlowPreference(Own);
	const isDark = useAskedDark();
	const nameOf = useFontName();
	return (
		<div className={styles.section}>
			<Choices
				label={(value) => t(value)}
				options={CHOICES}
				picture={(value) => (
					<Preview className={styles.picture} isDark={isDark} look={value} own={own} style={style} />
				)}
				preference={Look}
				title={t("colors")}
			>
				{look === "own" ? (
					<div className={styles.fields}>
						<ColorField label={t("mainColor")} onChange={(main) => setOwn({ ...own, main })} value={own.main} />
						<ColorField
							fallback={{
								color: lookOf("own", { ...own, ground: "" }).sheets[isDark ? 1 : 0][
									"semantic-color-background-canvas"
								]!,
								text: t("groundNone"),
							}}
							label={t("groundColor")}
							onChange={(ground) => setOwn({ ...own, ground })}
							value={own.ground}
						/>
						<ColorField
							fallback={{
								color: lookOf("own", { ...own, text: "" }).sheets[isDark ? 1 : 0][
									"semantic-color-text-primary"
								]!,
								text: t("textNone"),
							}}
							label={t("textColor")}
							onChange={(text) => setOwn({ ...own, text })}
							value={own.text}
						/>
						<ErrorLine text={problem} />
					</div>
				) : null}
			</Choices>
			<Choices
				icon={<Contrast aria-hidden="true" size={20} strokeWidth={1.75} />}
				label={(value) => t(value)}
				options={SCHEMES}
				preference={Scheme}
				title={t("scheme")}
			/>
			<Choices
				icon={<ShapesIcon />}
				label={(value) => t(value)}
				options={STYLES}
				preference={Style}
				title={t("style")}
			/>
			<div className={styles.apart}>
				<Choices
					label={nameOf}
					layout="wide"
					options={FONT_NAMES}
					picture={(value) => <Sample font={value} name={nameOf(value)} style={style} />}
					preference={FontChoice}
					title={t("font")}
				/>
			</div>
			<Choices
				icon={<ALargeSmall aria-hidden="true" size={20} strokeWidth={1.75} />}
				label={(value) => `${value} %`}
				options={SIZES}
				preference={FontSize}
				title={t("fontSize")}
			/>
			<div className={styles.apart}>
				<BackgroundSection isAsked={piece[0] === MAKE} isDark={isDark} onAnswered={() => onPiece([], "replace")} />
				<OnOff icon={<EditIcon />} preference={MessageField} title={t("messageField")}>
					<span className={styles.note}>{t("messageFieldWhat")}</span>
				</OnOff>
			</div>
			<OnOff icon={<LayersIcon />} preference={SidebarGroups} title={t("groups")} />
			<AvatarSection isAsked={piece[0] === AVATAR} />
		</div>
	);
}

/** The font's name written in it, and what kind it is. */
function Sample({
	font,
	name,
	style,
}: {
	readonly font: FontName;
	readonly name: string;
	readonly style: StyleChoice;
}) {
	const { t } = useMessages(messages);
	const { text, heading } = facesOf(font, style);
	const category = font === "style" ? undefined : FONTS[font].category;
	return (
		<span className={styles.sample}>
			<span className={styles.sampleName} style={{ fontFamily: heading }}>
				{name}
			</span>
			<span className={styles.sampleText} style={{ fontFamily: text }}>
				Aa Bb 123 {category === undefined || category === "system" ? "" : t(category)}
			</span>
		</span>
	);
}
