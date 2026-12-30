// The section of a person's settings for the themes: every theme as a small picture of the page in it, the colors of
// their own, Pi Roam's own light and dark, the style, the font and the background.

import { EditIcon, ErrorLine, ShapesIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import { Theme as Scheme } from "@earendil-works/pi-roam/v1/web/chrome";
import { type PreferenceSectionProps, usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { BackgroundSection } from "./background-settings.tsx";
import { Choices } from "./choices.tsx";
import { ColorField } from "./color-field.tsx";
import { facesOf, useFontName } from "./font-choice.tsx";
import { FONT_NAMES, FONTS, type FontName, SIZES } from "./fonts.ts";
import { ALargeSmall, Contrast } from "./icons.tsx";
import { messages } from "./messages.ts";
import {
	CHOICES,
	FontChoice,
	FontSize,
	Look,
	MAKE,
	MessageField,
	Own,
	SCHEMES,
	STYLES,
	Style,
	type StyleChoice,
} from "./preference.ts";
import { Preview } from "./preview.tsx";
import { useAskedDark } from "./scheme.ts";
import { FIELD_CHOICES } from "./seasons/match.ts";
import styles from "./settings.module.css";
import { lookOf } from "./sheet.ts";
import { useSlowPreference } from "./slow-set.ts";

export function ThemesSection({ piece, onPiece }: PreferenceSectionProps) {
	const { t } = useMessages(messages);
	const [look] = usePreference(Look);
	const [style] = usePreference(Style);
	const [own, setOwn, problem] = useSlowPreference(Own);
	const [field] = usePreference(MessageField);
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
				<Choices
					icon={<EditIcon />}
					label={(value) => t(value)}
					options={FIELD_CHOICES}
					preference={MessageField}
					title={t("messageField")}
				>
					{field === "match" ? <span className={styles.note}>{t("matchWhat")}</span> : null}
				</Choices>
			</div>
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
