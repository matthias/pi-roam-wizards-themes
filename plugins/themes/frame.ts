// The frame of the page: Pi Roam's own, or that of wizards, where the page is a sheet set into the frame. It is laid over
// Pi Roam's own page by the names it marks its parts with. What is in the sidebar is not touched: that is the plugin
// Sidebar's.

import { ATTRIBUTE, RAIL, STYLE_ATTRIBUTE } from "./kit/look.ts";
import { SIDEBAR } from "./kit/places.ts";

const FRAMED = `:root[${STYLE_ATTRIBUTE}="rounded"]`;
const APP = `${FRAMED} [data-coding-app="desktop"]`;
const BAR = `${APP} > ${SIDEBAR}`;
const LINE = "[data-coding-item] > div:first-child";
const TABS = `${APP} > main [data-pane-tabs]`;
/** Between a tab and the edge of the page. */
const TAB_GAP = "0.3125rem";

export const FRAME_CSS = `${FRAMED} {
	--wizards-gap: 0.5rem;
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
${BAR} ${LINE}:has([data-active]) { background: var(--wizards-page, var(--semantic-color-background-canvas)); box-shadow: 0 1px 2px rgb(0 0 0 / 0.08); }`;
