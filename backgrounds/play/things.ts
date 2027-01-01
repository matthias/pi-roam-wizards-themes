// What of the page a shot can hit, and the few things it opens. Decided by what an element is, never by its name: only
// what merely shows something. Whatever might change, send or start something is left alone, and so is all in doubt.

import { type Box, beneath } from "./stage.ts";

const THING =
	'a, button, input, textarea, select, summary, label, [role="button"], [role="tab"], [role="option"], [role="switch"], [role="checkbox"], [role="radio"], [contenteditable="true"], [aria-haspopup]';
/** Where pages, things and places of Pi are. Other addresses may do something. */
const SHOWS = /^\/(?:(?:at\/)?w\/.+)?$/u;

export type Thing = { readonly element: HTMLElement; readonly box: Box; readonly opens: boolean };

const isPlainLink = (element: HTMLElement): boolean => {
	if (!(element instanceof HTMLAnchorElement) || !element.hasAttribute("href")) return false;
	if (element.hasAttribute("download") || !["", "_self"].includes(element.target)) return false;
	if (![null, "link", "tab"].includes(element.getAttribute("role"))) return false;
	return element.origin === window.location.origin && SHOWS.test(element.pathname);
};
const isTab = (element: HTMLElement): boolean =>
	element.getAttribute("role") === "tab" &&
	element.closest('[role="tablist"]') !== null &&
	(element instanceof HTMLButtonElement ? element.form === null : !(element instanceof HTMLAnchorElement));

const opens = (element: HTMLElement): boolean =>
	(isPlainLink(element) || isTab(element)) &&
	!element.hasAttribute("aria-haspopup") &&
	!element.matches(':disabled, [aria-disabled="true"]');

/** What is at a place, if it is something one could press. */
export function thingAt(x: number, y: number): Thing | undefined {
	const element = beneath(() => document.elementFromPoint(x, y))?.closest<HTMLElement>(THING);
	if (!element) return undefined;
	return { element, box: element.getBoundingClientRect(), opens: opens(element) };
}
