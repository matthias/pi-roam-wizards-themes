// What dresses the page: the sheet of every theme and style, the one for what is a person's own, and the light or dark a
// colored page needs. A script in the page's head does it, so the first frame has it. The page does it again when that
// script is missing or another version's: Pi Roam loads a plugin into pages that are open already, and its service worker
// may answer with a page it kept.

import { FRAME_CSS } from "./frame.ts";
import { ATTRIBUTE, GROUND, HELD_NIGHT, Look, STYLE_ATTRIBUTE, STYLES, Style } from "./kit/look.ts";
import { THEMES, type Theme } from "./kit/themes.ts";
import { isDark, sheetsOf, type Tokens } from "./kit/tokens.ts";
import { OWN_GROUND, PI_SCHEME, REMEMBERED, REMEMBERED_SHEET, REMEMBERED_STYLE } from "./preference.ts";
import { SHAPE_CSS } from "./shape.ts";

const themes = Object.entries(THEMES).map(([name, theme]: [string, Theme]) => {
	const sheets = sheetsOf(theme);
	return theme.ground === undefined
		? { name, sheets }
		: { name, sheets, scheme: isDark(theme.ground.background) ? "dark" : "light" };
});
const block = (tokens: Tokens) =>
	`{${Object.entries(tokens)
		.map(([name, value]) => `--${name}:${value}`)
		.join(";")}}`;

/** Backgrounds has a page of its own in the settings for those without Themes. Here it is a part of the page of Themes. */
const PAGE_CSS = `li:has(> [data-me-section="wizards-backgrounds"]){display:none}`;

/** A theme with a ground shows it as the light and a deeper tone of it as the dark. */
const css = `${themes
	.map(({ name, sheets: [light, dark], scheme }) => {
		const here = `:root[${ATTRIBUTE}="${name}"]`;
		return scheme === undefined
			? `${here}${block(light)}@media (prefers-color-scheme: dark){${here}:not([data-color-scheme="light"])${block(dark)}}${here}[data-color-scheme="dark"]${block(dark)}`
			: `${here}${block(light)}${here}[${GROUND}="deep"]${block(dark)}`;
	})
	.join("")}${SHAPE_CSS}\n${FRAME_CSS}\n${PAGE_CSS}`;

const SHEETS = {
	css,
	/** The scheme a theme with a ground needs. */
	grounds: Object.fromEntries(themes.flatMap(({ name, scheme }) => (scheme === undefined ? [] : [[name, scheme]]))),
	looks: ["own", ...themes.map(({ name }) => name)],
	styles: STYLES.filter((style) => style !== "pi"),
	look: Look.default as string,
	style: Style.default as string,
	names: {
		dressed: "wizards.themes.dressed",
		look: ATTRIBUTE,
		style: STYLE_ATTRIBUTE,
		ground: GROUND,
		ownGround: OWN_GROUND,
		heldNight: HELD_NIGHT,
		keptScheme: PI_SCHEME,
		keptLook: REMEMBERED,
		keptStyle: REMEMBERED_STYLE,
		keptSheet: REMEMBERED_SHEET,
	},
};

/** Tells one version's sheets from another's. */
const VERSION = [...JSON.stringify(SHEETS)].reduce((sum, one) => (sum * 31 + one.charCodeAt(0)) | 0, 7);

type Dressed = { readonly version: number; readonly own: CSSStyleSheet; readonly undress: () => void };

/**
 * Its own text is the head script, so it uses nothing from around it. Sheets are adopted after the page's own styles, so
 * they win over Pi Roam's tokens; the page's rules allow no `<style>`. On a theme's ground the page takes the scheme the
 * shown tone needs, so whatever Pi Roam draws in its own dark or light colors fits it.
 */
function dress({ css, grounds, looks, styles, look, style, names }: typeof SHEETS, version: number): Dressed {
	const root = document.documentElement;
	const sheet = new CSSStyleSheet();
	sheet.replaceSync(css);
	const own = new CSSStyleSheet();
	document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet, own];
	const kept = (key: string) => {
		try {
			return localStorage.getItem(key);
		} catch {
			// No storage here: the theme shows once the person's preference is read.
			return null;
		}
	};
	const night = matchMedia("(prefers-color-scheme: dark)");
	const follow = () => {
		const asked = kept(names.keptScheme);
		const chosen = asked === "light" || asked === "dark" ? asked : undefined;
		const worn = root.getAttribute(names.look) ?? "";
		const ground = worn === "own" ? (root.getAttribute(names.ownGround) ?? undefined) : grounds[worn];
		if (ground === undefined && !root.hasAttribute(names.ground)) return;
		const held = root.getAttribute(names.heldNight);
		const isNight = held === null ? night.matches : held === "yes";
		const isDeep = (chosen ?? (isNight ? "dark" : "light")) === "dark";
		if (ground === undefined) root.removeAttribute(names.ground);
		else root.setAttribute(names.ground, isDeep ? "deep" : "");
		const shown = ground === undefined ? chosen : isDeep ? "dark" : ground;
		if (root.dataset.colorScheme === shown) return;
		if (shown === undefined) delete root.dataset.colorScheme;
		else root.dataset.colorScheme = shown;
	};
	const keptLook = kept(names.keptLook) ?? look;
	if (looks.includes(keptLook)) root.setAttribute(names.look, keptLook);
	const keptStyle = kept(names.keptStyle) ?? style;
	if ((styles as string[]).includes(keptStyle)) root.setAttribute(names.style, keptStyle);
	try {
		const { css, ground } = JSON.parse(kept(names.keptSheet) ?? "{}");
		if (typeof css === "string") own.replaceSync(css);
		if (ground === "light" || ground === "dark") root.setAttribute(names.ownGround, ground);
	} catch {
		// Nothing that can be read: the page writes it anew.
	}
	follow();
	night.addEventListener("change", follow);
	const watch = new MutationObserver(follow);
	watch.observe(root, { attributeFilter: ["data-color-scheme", names.look, names.ownGround, names.heldNight] });
	const dressed = {
		version,
		own,
		undress: () => {
			watch.disconnect();
			night.removeEventListener("change", follow);
			document.adoptedStyleSheets = document.adoptedStyleSheets.filter((one) => one !== sheet && one !== own);
		},
	};
	(window as unknown as Record<symbol, unknown>)[Symbol.for(names.dressed)] = dressed;
	return dressed;
}

export const HEAD_SCRIPT = `(${dress.toString()})(${JSON.stringify(SHEETS)}, ${VERSION});`;

/** Before there was `undress`, a head script left these on `<html>`, where its sheet still answers to them. */
const FORMER = ["data-wizards-theme", "data-wizards-style", "data-wizards-ground", "data-wizards-own-ground"];

/** The page as this version dresses it, whatever its head did; answers the sheet for what is a person's own. */
export function dressPage(): CSSStyleSheet {
	const found = (window as unknown as Record<symbol, Dressed | undefined>)[Symbol.for(SHEETS.names.dressed)];
	if (found?.version === VERSION) return found.own;
	found?.undress();
	for (const name of FORMER) document.documentElement.removeAttribute(name);
	return dress(SHEETS, VERSION).own;
}
