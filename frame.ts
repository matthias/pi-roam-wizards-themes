// The frame of the page: Pi Roam's own, or that of wizards. There the page is a sheet set into the frame, the
// collapsed sidebar keeps its rows as icons, and it opens and closes in one movement. All of it is laid over Pi Roam's
// own sidebar by the names it marks its parts with, so whatever Pi Roam or a plugin adds to it is in it too.

import { ATTRIBUTE, STYLE_ATTRIBUTE } from "./preference.ts";

const FRAMED = `:root[${STYLE_ATTRIBUTE}="rounded"]`;
const APP = `${FRAMED} [data-coding-app="desktop"]`;
export const SIDEBAR = "aside[data-coding-sidebar]";
const BAR = `${APP} > ${SIDEBAR}`;
const DENSE = `${BAR}[data-collapsed]`;
const LINE = "[data-coding-item] > div:first-child";
const ARCHIVE = "[data-coding-archive-fold]";
const CHAT = '[data-coding-item-of="session"]';
/** A row that begins with an icon. In one step: a `:has()` within another is no CSS. */
const WITH_ICON = ":has(> div > :is(button, span):first-child svg)";
const CHAT_ICON = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.8" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>')}")`;

/** Runs once wherever Pi Roam's sidebar comes onto the page: how the plugin's web side learns of it. */
export const SIDEBAR_CAME = "wizards-sidebar-came";

/** The color of the frame, from that of the page: in a theme, and in Pi Roam's own colors. */
export const RAIL = {
	theme: "oklab(from var(--semantic-color-background-canvas) calc(l - 0.035) a b)",
	pi: "oklch(from var(--semantic-color-background-canvas) calc(l - 0.035) 0.006 80)",
} as const;

export const FRAME_CSS = `@keyframes ${SIDEBAR_CAME} { from { outline-color: transparent; } }
${FRAMED} {
	--wizards-gap: 0.5rem;
	--wizards-move: 220ms cubic-bezier(0.3, 0.7, 0.2, 1);
	--wizards-rail: ${RAIL.theme};
}
${FRAMED}:not([${ATTRIBUTE}]) { --wizards-rail: ${RAIL.pi}; }
${APP} { background: var(--wizards-rail); }
${APP} > main {
	margin: var(--wizards-gap) var(--wizards-gap) var(--wizards-gap) 0;
	border-radius: 0.875rem;
	background: var(--wizards-page, var(--semantic-color-background-canvas));
	box-shadow: 0 0 0 1px rgb(0 0 0 / 0.04), 0 1px 3px rgb(0 0 0 / 0.06);
	overflow: clip;
}
/* Pi Roam's row over the page moves in with it. A place's own name says what a collapsed sidebar no longer does; here it still does. */
${FRAMED} :has(> * [data-coding-app="desktop"]) > header[data-top-bar="row"] { inset-block-start: calc(var(--titlebar-area-y, 0px) + var(--wizards-gap)); left: calc(-1 * var(--wizards-gap)); }
${APP} .wizards-bar[data-top] { top: calc(var(--titlebar-area-y, 0px) + var(--wizards-gap)); }
${FRAMED}:has(${SIDEBAR} [data-coding-thing][data-active]) header[data-top-bar="row"] > [data-title-bar-slot="title"] { display: none; }
${APP} > [data-coding-splitter]:not(:hover, :focus-visible) { background: transparent; }
${BAR} {
	border-color: transparent;
	border-image: none;
	background: transparent;
	padding-block-start: var(--wizards-gap);
	overflow: hidden;
	animation: ${SIDEBAR_CAME} 1ms;
}
${BAR} ${LINE}:has([data-active]) { background: var(--wizards-page, var(--semantic-color-background-canvas)); box-shadow: 0 1px 2px rgb(0 0 0 / 0.08); }
${DENSE} { inline-size: calc(2 * (var(--rail-inset) + var(--rail-row-start)) + var(--semantic-dimension-size-icon)); }
${DENSE} > div:has(> * [data-coding-rail]) { content-visibility: visible; }
${DENSE} > [data-coding-compact-top] { display: none; }
${DENSE} [data-coding-rail] [style*="--rail-depth"] { --rail-depth: 0 !important; }
${DENSE} [data-coding-item]:not(${CHAT}, ${WITH_ICON}),
${DENSE} [data-coding-places] li:not([data-coding-item]) > button:not(${ARCHIVE}),
${DENSE} :is([data-coding-empty-note], [data-coding-pinned-note], [data-coding-archive] > :not(:first-child)),
${DENSE} [data-coding-section] :is(h2, h3) { display: none; }
/* A chat has no icon of its own: a speech bubble, with a dot while Pi Roam marks it. */
${DENSE} ${CHAT}:not(${WITH_ICON}) > div:first-child::before {
	content: "";
	flex: none;
	inline-size: var(--semantic-dimension-size-icon);
	block-size: var(--semantic-dimension-size-icon);
	background: var(--semantic-color-text-secondary);
	mask: ${CHAT_ICON} center / contain no-repeat;
}
${DENSE} ${CHAT} > div:first-child:has([data-session-mark])::after {
	content: "";
	position: absolute;
	inset-block-start: 5px;
	inset-inline-end: 7px;
	inline-size: 7px;
	block-size: 7px;
	border-radius: 50%;
	background: var(--semantic-color-background-fill-selected);
}
${DENSE} ${LINE} > a { position: absolute; inset: 0; max-inline-size: none; }
${DENSE} :is([data-coding-row-name], [data-coding-new-label], [data-command-menu-button] > span:last-child),
${DENSE} :is(${LINE} > span:last-child, [data-coding-new-more]) { opacity: 0; pointer-events: none; }
${DENSE} ${ARCHIVE} > :not(:first-child) { display: none; }
${DENSE} ${ARCHIVE} { column-gap: 0; justify-content: start; }
${DENSE} [data-coding-rail] { overflow: hidden; }
@media (prefers-reduced-motion: no-preference) {
	${BAR}:not(:has(+ [data-coding-splitter]:active)) { transition: inline-size var(--wizards-move); }
	${BAR} ${LINE} { transition: padding var(--wizards-move); }
	${BAR} :is([data-coding-row-name], [data-coding-new-label], [data-command-menu-button] > span:last-child, [data-coding-new-more]) {
		transition: opacity 140ms ease-out;
	}
}`;
