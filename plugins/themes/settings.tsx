// The section of a person's settings for the themes: the styles and the colors as small pictures of the page, light
// and dark, what other plugins here add, and the font.

import { ErrorLine, KeyboardArrowDownIcon, useMessages, useRegistry } from "@earendil-works/pi-roam/v1/web";
import { Theme as Scheme } from "@earendil-works/pi-roam/v1/web/chrome";
import { type PreferenceSectionProps, usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { useId, useState } from "react";
import { facesOf, useFontName } from "./font-choice.tsx";
import { AS_TALL, FONT_NAMES, type FontName, SIZES } from "./fonts.ts";
import { ALargeSmall, Contrast, TypeIcon } from "./icons.tsx";
import { Choices } from "./kit/choices.tsx";
import { ColorField } from "./kit/color-field.tsx";
import { CHOICES, Look, lookOf, Own, STYLES, Style, type StyleChoice } from "./kit/look.ts";
import { ThemeParts } from "./kit/places.ts";
import { Preview } from "./kit/preview.tsx";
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
			<Choices
				icon={<Contrast aria-hidden="true" size={20} strokeWidth={1.75} />}
				label={(value) => t(value)}
				options={SCHEMES}
				preference={Scheme}
				title={t("scheme")}
			/>
			{useRegistry(ThemeParts)?.map(({ part, component: Part }) => (
				<div className={styles.apart} key={part}>
					<Part {...props} />
				</div>
			))}
			<FontField style={style} />
			<Choices
				icon={<ALargeSmall aria-hidden="true" size={20} strokeWidth={1.75} />}
				label={(value) => `${value} %`}
				options={SIZES}
				preference={FontSize}
				title={t("fontSize")}
			/>
		</div>
	);
}

/** The font in use, which opens all of them. */
function FontField({ style }: { readonly style: StyleChoice }) {
	const { t } = useMessages(messages);
	const [font] = usePreference(FontChoice);
	const [isOpen, setOpen] = useState(false);
	const nameOf = useFontName();
	const id = useId();
	return (
		<div className={styles.row}>
			<div className={styles.title} id={id}>
				<TypeIcon aria-hidden="true" size={20} strokeWidth={1.75} />
				{t("font")}
			</div>
			<button
				aria-expanded={isOpen}
				aria-labelledby={`${id} ${id}-name`}
				className={styles.chosen}
				data-wizards-open="font"
				onClick={() => setOpen(!isOpen)}
				type="button"
			>
				<Letters font={font} style={style} />
				<span className={styles.sampleName} id={`${id}-name`}>
					{nameOf(font)}
				</span>
				<KeyboardArrowDownIcon />
			</button>
			{isOpen ? (
				<Choices
					label={nameOf}
					layout="tiles"
					options={FONT_NAMES}
					picture={(value) => (
						<span className={styles.sample}>
							<Letters font={value} style={style} />
							<span className={styles.sampleName}>{nameOf(value)}</span>
						</span>
					)}
					preference={FontChoice}
					title={t("font")}
				/>
			) : null}
		</div>
	);
}

function Letters({ font, style }: { readonly font: FontName; readonly style: StyleChoice }) {
	return (
		<span
			aria-hidden="true"
			className={styles.letters}
			style={{ fontFamily: facesOf(font, style).heading, fontSizeAdjust: AS_TALL }}
		>
			Aa
		</span>
	);
}
