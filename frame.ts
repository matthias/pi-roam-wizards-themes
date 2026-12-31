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
const TABS = `${APP} > main [data-pane-tabs]`;
/** Between a tab and the edge of the page. */
const TAB_GAP = "0.3125rem";
const CHAT_ICON = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.8" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>')}")`;

/** The place of the avatar in the sidebar (`avatar/spot.tsx`). */
export const PERSON = "[data-wizards-person]";

/** Marks the sidebar of UX-reframe, which has New, Search and all else in a place of its own. */
const REFRAMED = ":has(.ia-start)";
/** The sidebar with the avatar, while it is not collapsed. */
const OPEN = `${SIDEBAR}:not([data-collapsed]):has(> ${PERSON})`;
/** Pi Roam's own New and Search in it. */
const ACTIONS = `${OPEN} [data-coding-rail-actions]:not(${REFRAMED})`;
/** Pi Roam's own icon for New. */
const PLUS = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960"><path d="M444-444H240v-72h204v-204h72v204h204v72H516v204h-72v-204Z"/></svg>')}")`;

/** Runs once wherever Pi Roam's sidebar comes onto the page: how the plugin's web side learns of it. */
export const SIDEBAR_CAME = "wizards-sidebar-came";

/** The color of the frame, from that of the page: in a theme, and in Pi Roam's own colors. */
export const RAIL = {
	theme: "oklab(from var(--semantic-color-background-canvas) calc(l - 0.035) a b)",
	pi: "oklch(from var(--semantic-color-background-canvas) calc(l - 0.035) 0.006 80)",
} as const;

export const FRAME_CSS = `@keyframes ${SIDEBAR_CAME} { from { outline-color: transparent; } }
${SIDEBAR} { animation: ${SIDEBAR_CAME} 1ms; }
/* The avatar opens what Pi Roam's name at the end of the title bar opens: one of them is enough. */
:root:has(${SIDEBAR} > ${PERSON}) header[data-top-bar] [data-account] { display: none; }
${DENSE} > [data-coding-title-row]:has(+ ${PERSON}) { margin-block-end: 0; }
/* Open, New and Search are icons at the end of the avatar's row. They stay Pi Roam's own, in their place in the page: only
 * laid up there. New is the button of its menu, which has all that the row does and more. */
${OPEN} { position: relative; }
${OPEN} [data-coding-rail-scroll], ${OPEN} :has(> [data-coding-rail-scroll]) { position: static !important; }
${OPEN} > ${PERSON} > button { inline-size: calc(100% - 4.5rem); }
${ACTIONS} > :has(> [data-coding-new-more]) { display: contents; }
${ACTIONS} > :has(> [data-coding-new-more]) > [data-coding-new] { display: none; }
${ACTIONS} :is([data-coding-new-more], [data-command-menu-button]) {
	position: absolute;
	inset-block-start: calc(var(--title-row-block-size, 0px) + var(--semantic-dimension-space-gap-small) + 20px - 1rem);
	inset-inline-end: var(--rail-inset);
	inline-size: 2rem;
	block-size: 2rem;
	min-block-size: 0;
	margin: 0;
	padding: 0;
	justify-content: center;
	opacity: 1;
}
${ACTIONS} [data-coding-new-more] { inset-inline-end: calc(var(--rail-inset) + 2.25rem); }
${ACTIONS} [data-coding-new-more] > svg { display: none; }
${ACTIONS} [data-coding-new-more]::after {
	content: "";
	inline-size: var(--semantic-dimension-size-icon);
	block-size: var(--semantic-dimension-size-icon);
	background: currentColor;
	mask: ${PLUS} center / contain no-repeat;
}
${ACTIONS} [data-command-menu-button] > span:last-child { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
/* Pi Roam's own sidebar: the avatar is as far from its edges as the rows are, and collapsed below the line of the tabs. */
:root:not([${STYLE_ATTRIBUTE}="rounded"]) ${SIDEBAR} {
	> ${PERSON} { padding-block-start: var(--semantic-dimension-space-gap-small); }
	&[data-collapsed] > ${PERSON} { padding-inline: calc(50% - 20px); }
	&[data-collapsed] > ${PERSON} > button { padding: 0; }
	&[data-collapsed] ${PERSON} [data-wizards-person-name] { display: none; }
	${PERSON} + [data-coding-compact-top] { margin-block-start: 0; }
}
:root:not([${STYLE_ATTRIBUTE}="rounded"]) [data-coding-app="desktop"]:has([data-title-row="up"]) ${SIDEBAR}[data-collapsed] > ${PERSON} {
	padding-block-start: calc(var(--app-title-row, 0px) - var(--title-row-block-size, 0px) + var(--semantic-dimension-space-gap-small));
}
${DENSE} ${PERSON} [data-wizards-person-name] { opacity: 0; }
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
/* The tabs of a page lie in its round corner: round themselves, away from its edge, and without the lines of a square tab. */
${TABS}[data-top-band] { box-sizing: border-box; padding-inline-start: calc(var(--band-clear-left, 0px) + ${TAB_GAP}); }
${TABS} [role="tablist"] { gap: 2px; }
${TABS} [data-pane-tab] { block-size: calc(100% - 2 * ${TAB_GAP}); align-self: center; border-radius: var(--semantic-dimension-radius-small); }
${TABS} [data-pane-tab]::before { content: none; }
${TABS} [data-pane-tab][data-active] { background: var(--semantic-color-background-fill-ghost-neutral-hover); }
${APP} > [data-coding-splitter]:not(:hover, :focus-visible) { background: transparent; }
${BAR} {
	border-color: transparent;
	border-image: none;
	background: transparent;
	padding-block-start: var(--wizards-gap);
	overflow: hidden;
}
${BAR} ${LINE}:has([data-active]) { background: var(--wizards-page, var(--semantic-color-background-canvas)); box-shadow: 0 1px 2px rgb(0 0 0 / 0.08); }
${DENSE} { inline-size: calc(2 * (var(--rail-inset) + var(--rail-row-start)) + var(--semantic-dimension-size-icon)); }
${DENSE} > div:has(> * [data-coding-rail]) { content-visibility: visible; }
${DENSE} > [data-coding-compact-top]:not(${REFRAMED}) { display: none; }
${DENSE}:has(> [data-coding-compact-top] .ia-start) [data-coding-rail-actions] { display: none; }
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
