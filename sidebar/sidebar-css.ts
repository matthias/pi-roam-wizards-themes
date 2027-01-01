// Pi Roam's sidebar as this plugin arranges it: the person with New and Search in one row at its top, and in the style
// Rounded of Themes a collapsed sidebar that keeps its rows as icons, and opens and closes in one movement. All of it is
// laid over Pi Roam's own sidebar by the names it marks its parts with, so whatever Pi Roam or a plugin adds to it is in
// it too.

import { GROUPS_CSS } from "./groups-css.ts";
import { STYLE_ATTRIBUTE } from "../kit/look.ts";
import { PERSON, SIDEBAR } from "../kit/places.ts";

const APP = `:root[${STYLE_ATTRIBUTE}="rounded"] [data-coding-app="desktop"]`;
const BAR = `${APP} > ${SIDEBAR}`;
const DENSE = `${BAR}[data-collapsed]`;
/** Pi Roam marks its pinned chats another way than all other rows. */
const PINNED_CHAT = "[data-coding-pinned-item]";
const LINE = `:is([data-coding-item], ${PINNED_CHAT}) > div:first-child`;
const ARCHIVE = "[data-coding-archive-fold]";
const CHAT = `:is([data-coding-item-of="session"], ${PINNED_CHAT})`;
/** A row that begins with an icon. In one step: a `:has()` within another is no CSS. */
const WITH_ICON = ":has(> div > :is(button, span):first-child svg)";
const CHAT_ICON = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.8" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>')}")`;

const MOVE = "220ms cubic-bezier(0.3, 0.7, 0.2, 1)";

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

export const SIDEBAR_CSS = `@keyframes ${SIDEBAR_CAME} { from { outline-color: transparent; } }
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
	${BAR}:not(:has(+ [data-coding-splitter]:active)) { transition: inline-size ${MOVE}; }
	${BAR} ${LINE} { transition: padding ${MOVE}; }
	${BAR} :is([data-coding-row-name], [data-coding-new-label], [data-command-menu-button] > span:last-child, [data-coding-new-more]) {
		transition: opacity 140ms ease-out;
	}
}
${GROUPS_CSS}`;
