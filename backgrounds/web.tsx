// The moving background behind every page with its game, what goes with it on the message field, and the section of a
// person's settings where they pick one.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { ImageIcon, pageHold } from "@earendil-works/pi-roam/v1/web";
import { preferenceSection } from "@earendil-works/pi-roam/v1/web/preferences";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { remember, useKnown } from "../kit/known.ts";
import { Look, Own } from "../kit/look.ts";
import { ThemeParts, ThemeRows } from "../kit/places.ts";
import { useAskedDark } from "../kit/scheme.ts";
import { BackgroundInstead, BackgroundRow } from "./menu.tsx";
import { messages } from "./messages.ts";
import { dressPage, REMEMBERED } from "./page-css.ts";
import { hasGame, mayPlay, play, whenAsked } from "./play/play.ts";
import { backgroundsPlugin } from "./plugin.ts";
import {
	Background,
	CityChoice,
	MessageField,
	OwnBackgrounds,
	readableBackgrounds,
	SECTION,
	ShowThrough,
} from "./preference.ts";
import { PageScene } from "./scene.tsx";
import { dressFields } from "./seasons/field.ts";
import { DRESS_OF } from "./seasons/match.ts";
import { BackgroundsPart, BackgroundsSection } from "./settings.tsx";
import { type Chosen, type Scenery, sceneryOf, sheetOf } from "./sheet.ts";

export default defineFacet((_host, self) => {
	dressPage();
	self.contribute(Translations, messages.translations);
	pageHold(self, BackgroundHold);
	preferenceSection(self, {
		name: SECTION,
		title: messages.message("backgrounds"),
		icon: ImageIcon,
		component: BackgroundsSection,
	});
	self.contribute(ThemeParts, [{ part: backgroundsPlugin.id("backgrounds"), order: 10, component: BackgroundsPart }]);
	self.contribute(ThemeRows, [
		{ piece: "background", order: 20, component: BackgroundRow, instead: BackgroundInstead },
	]);
});

/** Shows what the person chose; until their preferences are read, the page keeps what the head script put there. */
function BackgroundHold() {
	const chosen = useChosen();
	const isDark = useAskedDark();
	useLayoutEffect(() => {
		if (chosen === undefined) return;
		const css = sheetOf(chosen);
		dressPage().replaceSync(css);
		remember(REMEMBERED, css);
	}, [chosen]);
	const scenery = useMemo(() => chosen && sceneryOf(chosen), [chosen]);
	useSeason(chosen, scenery, isDark);
	const isPlayed = usePlay(scenery, isDark);
	return scenery ? (
		<PageScene isPlayed={isPlayed} palette={scenery.palettes[isDark ? 1 : 0]} settings={scenery.settings} />
	) : null;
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
	const background = useKnown(Background);
	const ownBackgrounds = useKnown(OwnBackgrounds);
	const city = useKnown(CityChoice);
	const through = useKnown(ShowThrough);
	return useMemo(
		() =>
			look && own && background && ownBackgrounds && city && through
				? { look, own, background, ownBackgrounds: readableBackgrounds(ownBackgrounds), city, through }
				: undefined,
		[look, own, background, ownBackgrounds, city, through],
	);
}
