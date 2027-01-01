// The themes on every page, and the section of a person's settings where they pick theirs.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { DrawIcon, pageHold } from "@earendil-works/pi-roam/v1/web";
import { preferenceSection } from "@earendil-works/pi-roam/v1/web/preferences";
import { useLayoutEffect, useMemo } from "react";
import { loadFonts } from "./app-fonts.ts";
import { offerFonts } from "./font-files.ts";
import { dressPage } from "./head.ts";
import { useHostHeader } from "./host-header.ts";
import { remember, useKnown } from "./kit/known.ts";
import { ATTRIBUTE, Look, lookOf, Own, STYLE_ATTRIBUTE, Style } from "./kit/look.ts";
import { BarRows, inOrder, PersonRows, ThemeParts, ThemeRows } from "./kit/places.ts";
import {
	FontInstead,
	FontRow,
	PersonThemes,
	StyleInstead,
	StyleRow,
	ThemeBarMenu,
	ThemesInstead,
	ThemesRow,
} from "./menu.tsx";
import { messages } from "./messages.ts";
import { themesPlugin } from "./plugin.ts";
import {
	FontChoice,
	FontSize,
	OWN_GROUND,
	REMEMBERED,
	REMEMBERED_SHEET,
	REMEMBERED_STYLE,
	SECTION,
} from "./preference.ts";
import { ThemesSection } from "./settings.tsx";
import { type Chosen, PI_SIZE, sheetOf } from "./sheet.ts";

export default defineFacet((host, self) => {
	host.serve(ThemeRows, { compose: inOrder });
	host.serve(ThemeParts, { compose: inOrder });
	dressPage();
	self.contribute(Translations, messages.translations);
	self.contribute(ThemeRows, [
		{ piece: "style", order: 10, component: StyleRow, instead: StyleInstead },
		{ piece: "font", order: 30, component: FontRow, instead: FontInstead },
	]);
	self.contribute(BarRows, [{ piece: "themes", order: 10, component: ThemesRow, instead: ThemesInstead }]);
	self.contribute(PersonRows, [{ part: themesPlugin.id("themes"), slot: "top", order: 10, component: PersonThemes }]);
	pageHold(self, LookHold);
	preferenceSection(self, {
		name: SECTION,
		title: messages.message("themes"),
		icon: DrawIcon,
		component: ThemesSection,
	});
});

/** Shows what the person chose; until their preferences are read, the page keeps what the head script put there. */
function LookHold() {
	const chosen = useChosen();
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
	return chosen ? <ThemeBarMenu /> : null;
}

/** All of it at once; `undefined` until it is read. */
function useChosen(): Chosen | undefined {
	const look = useKnown(Look);
	const own = useKnown(Own);
	const style = useKnown(Style);
	const font = useKnown(FontChoice);
	const size = useKnown(FontSize);
	return useMemo(
		() => (look && own && style && font && size ? { look, own, style, font, size } : undefined),
		[look, own, style, font, size],
	);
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
