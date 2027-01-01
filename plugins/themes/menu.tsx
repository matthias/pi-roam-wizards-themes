// What a person most often changes about the theme, in the menus on the sidebar: each at once and with the menu still
// open. What takes room opens beside it. All of it is in the settings (`settings.tsx`).

import { ErrorLine, Popover, useMessages, usePopup, useRegistry } from "@earendil-works/pi-roam/v1/web";
import { MeModalRoute, Theme as Scheme } from "@earendil-works/pi-roam/v1/web/chrome";
import { openModalRoute } from "@earendil-works/pi-roam/v1/web/kit";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { type CSSProperties, useRef, useState } from "react";
import { FontList, useFontName } from "./font-choice.tsx";
import { Monitor, Moon, Sun } from "./icons.tsx";
import { BarMenu } from "./kit/bar-menu.tsx";
import { Choices } from "./kit/choices.tsx";
import { ColorField, type ColorWords } from "./kit/color-field.tsx";
import { CHOICES, type Choice, Look, Own, STYLES, Style } from "./kit/look.ts";
import { type OwnColors, ownTheme } from "./kit/own.ts";
import { BarRows, ThemeRows } from "./kit/places.ts";
import { Beside, Instead, Opening } from "./kit/popup.tsx";
import { useAskedDark } from "./kit/scheme.ts";
import styles from "./kit/settings.module.css";
import { useSlowPreference } from "./kit/slow-set.ts";
import { THEMES, type Theme } from "./kit/themes.ts";
import { PI_TOKENS } from "./kit/tokens.ts";
import { messages } from "./messages.ts";
import { FontChoice, SCHEMES, SECTION } from "./preference.ts";

export const useColorWords = (): ColorWords => {
	const { t } = useMessages(messages);
	return { pickColor: (name) => t("pickColor", name), badColor: t("badColor"), clearColor: t("clearColor") };
};

const SCHEME_ICONS = { system: Monitor, light: Sun, dark: Moon } as const;
/** Light, dark or as the system. */
function SchemeChoice() {
	const { t } = useMessages(messages);
	return (
		<Choices
			label={(value) => t(value)}
			layout="icons"
			mark={(value) => {
				const Icon = SCHEME_ICONS[value];
				return <Icon aria-hidden="true" size={16} />;
			}}
			options={SCHEMES}
			preference={Scheme}
			title={t("scheme")}
		/>
	);
}

/** Every theme as a dot. `own`: a person's own colors while they change. */
function ColorDots({ own, onPress }: { readonly own?: OwnColors; readonly onPress?: (value: Choice) => void }) {
	const { t } = useMessages(messages);
	const isDark = useAskedDark();
	const [saved] = usePreference(Own);
	return (
		<Choices
			label={(value) => t(value)}
			layout="dots"
			onPress={onPress}
			options={CHOICES}
			picture={(value) => <span className={styles.dot} style={dotOf(value, own ?? saved, isDark)} />}
			preference={Look}
			title={t("colors")}
		/>
	);
}

export function StyleRow({ onShow }: { readonly onShow?: (() => void) | undefined }) {
	const { t } = useMessages(messages);
	const [style] = usePreference(Style);
	return <Opening content={<StyleList />} onShow={onShow} piece="style" title={t("style")} value={t(style)} />;
}

export function StyleInstead({ onBack }: { readonly onBack: () => void }) {
	const { t } = useMessages(messages);
	return (
		<Instead onBack={onBack} piece="style" title={t("style")}>
			<StyleList />
		</Instead>
	);
}

function StyleList() {
	const { t } = useMessages(messages);
	return <Choices label={(value) => t(value)} layout="list" options={STYLES} preference={Style} title={t("style")} />;
}

export function FontRow({ onShow }: { readonly onShow?: (() => void) | undefined }) {
	const { t } = useMessages(messages);
	const [font] = usePreference(FontChoice);
	const nameOf = useFontName();
	return <Opening content={<FontList />} onShow={onShow} piece="font" title={t("font")} value={nameOf(font)} />;
}

export function FontInstead({ onBack }: { readonly onBack: () => void }) {
	const { t } = useMessages(messages);
	return (
		<Instead onBack={onBack} piece="font" title={t("font")}>
			<FontList />
		</Instead>
	);
}

/** Style, background and font, and the way to all of it in the settings. */
function Rows({
	onLeave,
	onShow,
}: {
	readonly onLeave: () => void;
	/** Shows a piece another way than beside the menu. */
	readonly onShow?: ((piece: string) => void) | undefined;
}) {
	const { t } = useMessages(messages);
	const go = () => {
		onLeave();
		openModalRoute(MeModalRoute, [SECTION]);
	};
	return (
		<>
			{useRegistry(ThemeRows)?.map(({ piece, component: Row }) => (
				<Row key={piece} onLeave={onLeave} onShow={onShow && (() => onShow(piece))} />
			))}
			<hr />
			<button className={styles.entry} data-wizards-pick="all" onClick={go} type="button">
				{t("all")}
			</button>
		</>
	);
}

/** In the menu of the person at the top of the sidebar: light and dark, the colors, and the rest of the theme beside it. */
export function PersonThemes({ onLeave }: { readonly onLeave: () => void }) {
	const { t } = useMessages(messages);
	return (
		<div className={styles.rows}>
			<SchemeChoice />
			<ColorDots />
			<Opening content={<Rows onLeave={onLeave} />} piece="themes" title={t("themeSettings")} />
		</div>
	);
}

/** All about the theme: as the menu itself where Sidebar isn't installed, or behind its row in the menu of Sidebar. */
function ThemeChoices({
	isNarrow,
	onLeave,
	onBack,
}: {
	readonly isNarrow: boolean;
	readonly onLeave: () => void;
	/** Back to the menu this is shown in place of. */
	readonly onBack?: () => void;
}) {
	const { t } = useMessages(messages);
	const [own, setOwn, problem] = useSlowPreference(Own);
	const rows = useRegistry(ThemeRows);
	const words = useColorWords();
	/** Shown in place of all this where it is narrow. */
	const [shown, setShown] = useState<string>();
	const colors = useRef<HTMLDivElement>(null);
	const ownColor = usePopup();
	const ownField = (
		<>
			<ColorField
				label={t("mainColor")}
				onChange={(main) => setOwn({ ...own, main })}
				value={own.main}
				words={words}
			/>
			<ErrorLine text={problem} />
		</>
	);
	const goBack = () => setShown(undefined);
	if (shown === "own")
		return (
			<Instead onBack={goBack} piece="own" title={t("own")}>
				{ownField}
			</Instead>
		);
	const Shown = rows?.find(({ piece }) => piece === shown)?.instead;
	if (Shown) return <Shown onBack={goBack} onLeave={onLeave} />;
	const choices = (
		<>
			<SchemeChoice />
			<div ref={colors}>
				<ColorDots
					onPress={(value) => {
						if (value !== "own") return;
						if (isNarrow) setShown("own");
						else ownColor.onOpenChange(true);
					}}
					own={own}
				/>
			</div>
			<Popover.Root modal={false} popup={ownColor}>
				<Beside anchor={colors} piece="own" title={t("own")}>
					{ownField}
				</Beside>
			</Popover.Root>
			<Rows onLeave={onLeave} onShow={isNarrow ? setShown : undefined} />
		</>
	);
	return onBack ? (
		<Instead onBack={onBack} piece="themes" title={t("themeSettings")}>
			{choices}
		</Instead>
	) : (
		choices
	);
}

function ThemeMenu(props: { readonly isNarrow: boolean; readonly onLeave: () => void }) {
	return (
		<div className={styles.menu}>
			<ThemeChoices {...props} />
		</div>
	);
}

/** The menu on the sidebar, unless Sidebar has one with a row for this. */
export function ThemeBarMenu() {
	const { t } = useMessages(messages);
	return useRegistry(BarRows) === undefined ? <BarMenu content={ThemeMenu} title={t("themeSettings")} /> : null;
}

export function ThemesRow({
	onLeave,
	onShow,
}: {
	readonly onLeave: () => void;
	readonly onShow?: (() => void) | undefined;
}) {
	const { t } = useMessages(messages);
	return (
		<Opening
			content={<ThemeChoices isNarrow={false} onLeave={onLeave} />}
			onShow={onShow}
			piece="themes"
			title={t("themeSettings")}
		/>
	);
}

export function ThemesInstead(props: { readonly onLeave: () => void; readonly onBack: () => void }) {
	return <ThemeChoices isNarrow {...props} />;
}

/** A theme as a dot of its ground and its accent. */
function dotOf(choice: Choice, own: OwnColors, isDark: boolean): CSSProperties {
	const pi = PI_TOKENS[isDark ? 1 : 0];
	const theme: Theme | undefined = choice === "pi" ? undefined : choice === "own" ? ownTheme(own) : THEMES[choice];
	const { background, accent } =
		theme === undefined
			? {
					background: pi["semantic-color-background-canvas"],
					accent: pi["semantic-color-background-fill-selected"],
				}
			: (theme.ground ?? theme.light);
	return { background: `linear-gradient(135deg, ${accent} 50%, ${background} 50%)` };
}
