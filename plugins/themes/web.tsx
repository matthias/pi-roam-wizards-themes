// The section of a person's settings where they pick their theme, and its hold on every page.

import { defineFacet, type JsonValue, type Preference, Translations } from "@earendil-works/pi-roam/v1";
import { MyPreferences, readPreferenceValue } from "@earendil-works/pi-roam/v1/preferences";
import { DockToRightIcon, DrawIcon, ImageIcon, PersonIcon, pageHold, useHeld } from "@earendil-works/pi-roam/v1/web";
import { CodingRailSections } from "@earendil-works/pi-roam/v1/web/coding";
import { preferenceSection } from "@earendil-works/pi-roam/v1/web/preferences";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { loadFonts } from "./app-fonts.ts";
import { AvatarSection } from "./avatar/editor.tsx";
import { AvatarSpot } from "./avatar/spot.tsx";
import { BackgroundsSection } from "./background-settings.tsx";
import { offerFonts } from "./font-files.ts";
import { GROUP_SECTIONS } from "./groups.tsx";
import { dressPage } from "./head.ts";
import { useHostHeader } from "./host-header.ts";
import { BarMenu } from "./menu.tsx";
import { messages } from "./messages.ts";
import { hasGame, mayPlay, play, whenAsked } from "./play/play.ts";
import {
	ATTRIBUTE,
	AVATAR_SECTION,
	AvatarShown,
	BACKGROUNDS_SECTION,
	Background,
	CityChoice,
	FontChoice,
	FontSize,
	Look,
	MessageField,
	MyAvatar,
	OWN_GROUND,
	Own,
	OwnBackgrounds,
	REMEMBERED,
	REMEMBERED_SHEET,
	REMEMBERED_STYLE,
	readableBackgrounds,
	SECTION,
	ShowThrough,
	SIDEBAR_SECTION,
	STYLE_ATTRIBUTE,
	Style,
} from "./preference.ts";
import { PageScene } from "./scene.tsx";
import { useAskedDark } from "./scheme.ts";
import { dressFields } from "./seasons/field.ts";
import { DRESS_OF } from "./seasons/match.ts";
import { ThemesSection } from "./settings.tsx";
import { type Chosen, lookOf, PI_SIZE, type Scenery, sceneryOf, sheetOf } from "./sheet.ts";
import { SidebarExtras } from "./sidebar.tsx";
import { SidebarSection } from "./sidebar-settings.tsx";

export default defineFacet((_host, self) => {
	dressPage();
	self.contribute(Translations, messages.translations);
	self.contribute(CodingRailSections, GROUP_SECTIONS);
	pageHold(self, LookHold);
	preferenceSection(self, {
		name: SECTION,
		title: messages.message("themes"),
		icon: DrawIcon,
		component: ThemesSection,
	});
	preferenceSection(self, {
		name: SIDEBAR_SECTION,
		title: messages.message("sidebar"),
		icon: DockToRightIcon,
		component: SidebarSection,
	});
	preferenceSection(self, {
		name: AVATAR_SECTION,
		title: messages.message("avatar"),
		icon: PersonIcon,
		component: AvatarSection,
	});
	preferenceSection(self, {
		name: BACKGROUNDS_SECTION,
		title: messages.message("backgrounds"),
		icon: ImageIcon,
		component: BackgroundsSection,
	});
});

const CURRENT = ["current"] as const;

/** Shows what the person chose; until their preferences are read, the page keeps what the head script put there. */
function LookHold() {
	const chosen = useChosen();
	const isDark = useAskedDark();
	const { look, style, font, size } = chosen ?? {};
	useShown(look, ATTRIBUTE, REMEMBERED);
	useShown(style, STYLE_ATTRIBUTE, REMEMBERED_STYLE);
	useOwnSheet(chosen);
	useHostHeader(chosen !== undefined && lookOf(look ?? "pi", chosen.own).ground === "dark");
	usePiSize(size !== undefined && size !== 100);
	useLayoutEffect(() => {
		offerFonts();
		if (
			font === "geist" ||
			style === "rounded" ||
			document.documentElement.getAttribute(STYLE_ATTRIBUTE) === "rounded"
		)
			loadFonts();
	}, [style, font]);
	const scenery = useMemo(() => chosen && sceneryOf(chosen), [chosen]);
	useSeason(chosen, scenery, isDark);
	const isPlayed = usePlay(scenery, isDark);
	const avatar = useKnown(MyAvatar);
	const isShown = useKnown(AvatarShown);
	return (
		<>
			{scenery ? (
				<PageScene isPlayed={isPlayed} palette={scenery.palettes[isDark ? 1 : 0]} settings={scenery.settings} />
			) : null}
			{style === "rounded" ? <SidebarExtras /> : null}
			{chosen ? <BarMenu /> : null}
			{avatar && isShown ? <AvatarSpot avatar={avatar} /> : null}
		</>
	);
}

/** What is on the message fields. Made anew when the colors around it change: it reads from the page how dark it is. */
function useSeason(chosen: Chosen | undefined, scenery: Scenery | undefined, isDark: boolean): void {
	const isAsked = useKnown(MessageField);
	const season = isAsked && scenery ? DRESS_OF[scenery.settings.scene] : undefined;
	const { look, own } = chosen ?? {};
	// biome-ignore lint/correctness/useExhaustiveDependencies: the colors are not used here, but read from the page.
	useEffect(() => (season ? dressFields(season) : undefined), [season, isDark, look, own]);
}

/** The play mode of the background, from the moment someone asks for it to the end. In the background's colors. */
function usePlay(scenery: Scenery | undefined, isDark: boolean): boolean {
	const [isPlayed, setPlayed] = useState(false);
	const scene = scenery?.settings.scene;
	const palette = scenery?.palettes[isDark ? 1 : 0];
	const game = hasGame(scene) ? scene : undefined;
	useEffect(() => {
		// Another background, another game: this one is over.
		setPlayed(false);
		return game === undefined ? undefined : whenAsked(() => setPlayed((was) => !was && mayPlay()));
	}, [game]);
	useEffect(
		() => (isPlayed && game && palette ? play(game, palette, () => setPlayed(false)) : undefined),
		[isPlayed, game, palette],
	);
	return isPlayed;
}

/** All of it at once; `undefined` until it is read. */
function useChosen(): Chosen | undefined {
	const look = useKnown(Look);
	const own = useKnown(Own);
	const style = useKnown(Style);
	const font = useKnown(FontChoice);
	const size = useKnown(FontSize);
	const background = useKnown(Background);
	const ownBackgrounds = useKnown(OwnBackgrounds);
	const city = useKnown(CityChoice);
	const through = useKnown(ShowThrough);
	return useMemo(
		() =>
			look && own && style && font && size && background && ownBackgrounds && city && through
				? {
						look,
						own,
						style,
						font,
						size,
						background,
						ownBackgrounds: readableBackgrounds(ownBackgrounds),
						city,
						through,
					}
				: undefined,
		[look, own, style, font, size, background, ownBackgrounds, city, through],
	);
}

function useKnown<Value extends JsonValue>(preference: Preference<Value>): Value | undefined {
	const hold = useHeld(MyPreferences, { key: preference.name }, CURRENT);
	const current = hold.kind === "ready" ? hold.held.data.current : undefined;
	return useMemo(
		() => (current === undefined ? undefined : readPreferenceValue(preference, current)),
		[preference, current],
	);
}

function remember(key: string, value: string): void {
	try {
		localStorage.setItem(key, value);
	} catch {
		// No storage here: the next page starts as Pi Roam comes.
	}
}

/** Puts a choice on `<html>`, and keeps it for the next page's first frame. `pi` is Pi Roam as it comes. */
function useShown(value: string | undefined, attribute: string, remembered: string): void {
	useLayoutEffect(() => {
		if (value === undefined) return;
		if (value === "pi") document.documentElement.removeAttribute(attribute);
		else document.documentElement.setAttribute(attribute, value);
		remember(remembered, value);
	}, [value, attribute, remembered]);
}

/** Writes the sheet for what is the person's own. */
function useOwnSheet(chosen: Chosen | undefined): void {
	useLayoutEffect(() => {
		if (chosen === undefined) return;
		const css = sheetOf(chosen);
		const ground = chosen.look === "own" ? lookOf("own", chosen.own).ground : undefined;
		dressPage().replaceSync(css);
		if (ground === undefined) document.documentElement.removeAttribute(OWN_GROUND);
		else document.documentElement.setAttribute(OWN_GROUND, ground);
		remember(REMEMBERED_SHEET, JSON.stringify({ css, ground }));
	}, [chosen]);
}

/** Pi Roam writes its text size (Cmd +) on `<html>`, where a font size chosen here covers it: handed on, both count. */
function usePiSize(isCovered: boolean): void {
	useLayoutEffect(() => {
		const { style } = document.documentElement;
		if (!isCovered) {
			style.removeProperty(PI_SIZE);
			return;
		}
		const follow = () => {
			if (style.getPropertyValue(PI_SIZE) === style.fontSize) return;
			if (style.fontSize === "") style.removeProperty(PI_SIZE);
			else style.setProperty(PI_SIZE, style.fontSize);
		};
		follow();
		const watch = new MutationObserver(follow);
		watch.observe(document.documentElement, { attributeFilter: ["style"] });
		return () => watch.disconnect();
	}, [isCovered]);
}
