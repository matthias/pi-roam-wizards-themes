// Pi Roam's sidebar in the style Rounded of Themes: the name of an icon under the pointer while it is collapsed, and collapsing by
// itself on a window too narrow for both.

import { useEffect, useState } from "react";
import { themesNames } from "../kit/names.ts";
import { SIDEBAR } from "../kit/places.ts";
import { SIDEBAR_CAME } from "./sidebar-css.ts";

const NARROW = "(max-width: 1100px)";
/** Kept while the sidebar was collapsed for a narrow window, so it opens again on a wide one. */
const FOR_WIDTH = themesNames.id("collapsed-for-width");

const sidebar = () => document.querySelector<HTMLElement>(SIDEBAR);
const isDense = () => sidebar()?.hasAttribute("data-collapsed") === true;
/** Through Pi Roam's own button, so it knows and remembers. */
const turn = () => sidebar()?.querySelector<HTMLElement>("[data-coding-rail-collapse]")?.click();

function followWidth(): void {
	if (sidebar() === null) return;
	const isNarrow = window.matchMedia(NARROW).matches;
	const wasForWidth = localStorage.getItem(FOR_WIDTH) !== null;
	if (isNarrow === wasForWidth) return;
	if (isNarrow) {
		if (isDense()) return;
		localStorage.setItem(FOR_WIDTH, "yes");
		turn();
		return;
	}
	localStorage.removeItem(FOR_WIDTH);
	if (isDense()) turn();
}

export function SidebarExtras() {
	useEffect(() => {
		const width = window.matchMedia(NARROW);
		const came = (event: AnimationEvent) => {
			if (event.animationName === SIDEBAR_CAME) followWidth();
		};
		followWidth();
		width.addEventListener("change", followWidth);
		document.addEventListener("animationstart", came);
		return () => {
			width.removeEventListener("change", followWidth);
			document.removeEventListener("animationstart", came);
		};
	}, []);
	return <Hint />;
}

/** The name of the row under the pointer, or with the focus, beside the collapsed sidebar. */
function Hint() {
	const [shown, setShown] = useState<{ readonly name: string; readonly x: number; readonly y: number }>();
	useEffect(() => {
		const over = ({ target }: Event) => {
			const row =
				target instanceof Element && isDense() ? target.closest(`${SIDEBAR} [data-coding-item] > div`) : null;
			const name = row?.querySelector("[data-coding-row-name]")?.textContent;
			if (!row || !name) return setShown(undefined);
			const { right, top, height } = row.getBoundingClientRect();
			setShown({ name, x: right + 10, y: top + height / 2 });
		};
		const gone = () => setShown(undefined);
		document.addEventListener("pointerover", over);
		document.addEventListener("focusin", over);
		document.addEventListener("pointerdown", gone);
		return () => {
			document.removeEventListener("pointerover", over);
			document.removeEventListener("focusin", over);
			document.removeEventListener("pointerdown", gone);
		};
	}, []);
	if (shown === undefined) return null;
	return (
		<span
			data-wizards-hint=""
			role="tooltip"
			style={{
				position: "fixed",
				left: shown.x,
				top: shown.y,
				translate: "0 -50%",
				zIndex: 60,
				pointerEvents: "none",
				whiteSpace: "nowrap",
				padding: "4px 10px",
				borderRadius: 6,
				background: "var(--semantic-color-text-primary)",
				color: "var(--semantic-color-background-canvas)",
				font: "var(--semantic-typography-ui-secondary)",
			}}
		>
			{shown.name}
		</span>
	);
}
