// The section of a person's settings for the themes: the styles and the colors as small pictures of the page, light
// and dark, what other plugins here add, and the font.

import { ErrorLine, useMessages, useRegistry } from "@earendil-works/pi-roam/v1/web";
import { Theme as Scheme } from "@earendil-works/pi-roam/v1/web/chrome";
import { type PreferenceSectionProps, usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { facesOf, useFontName } from "./font-choice.tsx";
import { AS_TALL, FONT_NAMES, type FontName, SIZES } from "./fonts.ts";
import { Choices } from "./kit/choices.tsx";
import { ColorField } from "./kit/color-field.tsx";
import { CHOICES, Look, lookOf, Own, STYLES, Style, type StyleChoice } from "./kit/look.ts";
import { ThemeParts } from "./kit/places.ts";
import { Preview, Swatch } from "./kit/preview.tsx";
import { Fold } from "./kit/rows.tsx";
import { useAskedDark } from "./kit/scheme.ts";
import styles from "./kit/settings.module.css";
import { useSlowPreference } from "./kit/slow-set.ts";
import { useColorWords } from "./menu.tsx";
import { messages } from "./messages.ts";
import { FontChoice, FontSize, SCHEMES } from "./preference.ts";

export function ThemesSection(props: PreferenceSectionProps) {
	const { t } = useMessages(messages);
	const [look] = usePreference(Look);
	const [style] = usePreference(Style);
	const [own, setOwn, problem] = useSlowPreference(Own);
	const isDark = useAskedDark();
	const words = useColorWords();
	return (
		<div className={styles.section}>
			<Choices
				label={(value) => t(value)}
				layout="three"
				options={STYLES}
				picture={(value) => (
					<Preview
						className={styles.picture}
						isDark={isDark}
						letters={facesOf("style", value).heading}
						look={look}
						own={own}
						style={value}
					/>
				)}
				preference={Style}
				title={t("style")}
			/>
			<Choices label={(value) => t(value)} options={SCHEMES} preference={Scheme} title={t("scheme")} />
			<Choices
				label={(value) => t(value)}
				layout="five"
				options={CHOICES}
				picture={(value) => <Swatch className={styles.picture} isDark={isDark} look={value} own={own} />}
				preference={Look}
				title={t("colors")}
			>
				{look === "own" ? (
					<div className={styles.fields}>
						<ColorField
							label={t("mainColor")}
							onChange={(main) => setOwn({ ...own, main })}
							value={own.main}
							words={words}
						/>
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
							words={words}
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
							words={words}
						/>
						<ErrorLine text={problem} />
					</div>
				) : null}
			</Choices>
			{useRegistry(ThemeParts)?.map(({ part, component: Part }) => (
				<Part key={part} {...props} />
			))}
			<FontField style={style} />
		</div>
	);
}

/** The font in use, which opens all of them and the size. */
function FontField({ style }: { readonly style: StyleChoice }) {
	const { t } = useMessages(messages);
	const [font] = usePreference(FontChoice);
	const [size] = usePreference(FontSize);
	const nameOf = useFontName();
	return (
		<Fold
			piece="font"
			picture={<Sample font={font} style={style} />}
			title={t("font")}
			value={size === 100 ? nameOf(font) : `${nameOf(font)}, ${size} %`}
		>
			<Choices
				label={nameOf}
				layout="four"
				options={FONT_NAMES}
				picture={(value) => <Sample font={value} style={style} />}
				preference={FontChoice}
				title={t("font")}
			/>
			<Choices label={(value) => `${value} %`} options={SIZES} preference={FontSize} title={t("fontSize")} />
		</Fold>
	);
}

/** A headline and text in the font. */
function Sample({ font, style }: { readonly font: FontName; readonly style: StyleChoice }) {
	const { t } = useMessages(messages);
	const { text, heading } = facesOf(font, style);
	return (
		<span aria-hidden="true" className={styles.sample} style={{ fontFamily: text, fontSizeAdjust: AS_TALL }}>
			<span className={styles.sampleHead} style={{ fontFamily: heading }}>
				{t("headline")}
			</span>
			<span>{t("normalText")}</span>
		</span>
	);
}
