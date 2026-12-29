// The upper edges of what is on the page: cards, buttons, fields. Read rarely, and never while the page is busy.

import { type Box, beneath } from "./stage.ts";

const PARTS = 'button, input, textarea, [contenteditable="true"], [role="textbox"], table, article, h1, h2, img';
const MOST = 80;
const MOST_READ = 260;
/** How far up a part is searched for the card it is in. */
const UP = 5;

export type Edge = { readonly element: Element; box: Box };

export function readEdges(isKnown: WeakMap<Element, boolean>): Edge[] {
	const found = new Map<Element, Edge>();
	const { innerWidth, innerHeight } = window;
	const isBoxed = (element: Element) => {
		const known = isKnown.get(element);
		if (known !== undefined) return known;
		const style = getComputedStyle(element);
		const isPainted = style.backgroundColor !== "rgba(0, 0, 0, 0)" && style.backgroundColor !== "transparent";
		const isOne = isPainted || (Number.parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== "none");
		isKnown.set(element, isOne);
		return isOne;
	};
	let read = 0;
	for (const part of document.querySelectorAll(PARTS)) {
		if (++read > MOST_READ || found.size >= MOST) break;
		let element: Element | null = part;
		for (let n = 0; n < UP && element !== null && element !== document.body; n++, element = element.parentElement) {
			if (found.has(element)) break;
			if (!isBoxed(element)) continue;
			const box: DOMRect = element.getBoundingClientRect();
			if (box.width < 24 || box.height < 12 || box.width > innerWidth * 0.95) continue;
			if (box.y < 14 || box.y > innerHeight - 20 || box.x < 0 || box.right > innerWidth + 1) continue;
			// Only what is on top there, not what a menu covers.
			const top: Element | null = beneath(() => document.elementFromPoint(box.x + box.width / 2, box.y + 3));
			if (top === null || !(element.contains(top) || top.contains(element))) continue;
			found.set(element, { element, box });
		}
	}
	return [...found.values()];
}
