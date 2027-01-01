// A menu of our own for Pi Roam's sidebar, on a right click or a long press beside the rows. Sidebar has it; without that
// plugin Themes does.

import { Popover } from "@earendil-works/pi-roam/v1/web";
import { type ComponentType, useEffect, useRef, useState } from "react";
import { SIDEBAR } from "./places.ts";
import { useStayingPopup, walk } from "./popup.tsx";
import styles from "./settings.module.css";

/** How long a finger rests for the menu, and how far it may stray. */
const LONG_PRESS = 500;
const STRAY = 10;
/** The click of the finger that went up comes first. */
const AFTER_CLICK = 50;

/** The sidebar of a phone, a sheet over the page. */
const DRAWER = "[data-coding-drawer]";

const isBeside = (target: EventTarget | null) =>
	target instanceof Element &&
	target.closest(`${SIDEBAR}, ${DRAWER}`) !== null &&
	// A row has a menu of Pi Roam's, a heading one of its own.
	target.closest("[data-coding-item], [data-coding-pinned-item], [data-wizards-heading-menu]") === null;

const focusable = (one: Element | null) =>
	one instanceof HTMLElement && one !== document.body && one.isConnected ? one : false;

/** Too narrow for a second popup beside the menu. */
const NARROW = "(width < 40rem)";

/** Opens at the pointer; a row keeps its own menu. */
export function BarMenu({
	title,
	content: Content,
}: {
	readonly title: string;
	readonly content: ComponentType<{ readonly isNarrow: boolean; readonly onLeave: () => void }>;
}) {
	const [at, setAt] = useState<DOMRect>();
	const popup = useStayingPopup();
	const { onOpenChange } = popup;
	/** Had the focus before the press that opened the menu. */
	const before = useRef<Element>(null);
	useEffect(() => {
		const remember = () => {
			before.current = document.activeElement;
		};
		const open = (x: number, y: number) => {
			const show = () => {
				setAt(new DOMRect(x, y, 0, 0));
				onOpenChange(true);
			};
			const drawer = document.querySelector(DRAWER);
			if (drawer === null) return show();
			// A phone's sidebar takes every press beside it for itself, so it goes first; the page then shows what
			// changes. It is a step of the history, and going back closes a menu that is open by then.
			window.addEventListener("popstate", () => window.setTimeout(show), { once: true });
			drawer.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
		};
		/** Where a finger went down beside the rows, and when. */
		let held: { readonly x: number; readonly y: number; readonly since: number } | undefined;
		const asked = (event: MouseEvent) => {
			if (!isBeside(event.target)) return;
			event.preventDefault();
			// By keyboard there was no press.
			if (event.target === document.activeElement) remember();
			if (held === undefined) open(event.clientX, event.clientY);
		};
		// As on Pi Roam's rows: a Mac sends no `contextmenu` for it.
		const keyed = (event: KeyboardEvent) => {
			if (event.key !== "F10" || !event.shiftKey || !(event.target instanceof Element) || !isBeside(event.target))
				return;
			event.preventDefault();
			remember();
			const { x, y, width, height } = event.target.getBoundingClientRect();
			open(x + width / 2, y + height / 2);
		};
		// Safari on a phone has no `contextmenu`. The menu waits until the finger is up, which would pick from it.
		const down = ({ pointerType, target, clientX: x, clientY: y }: PointerEvent) => {
			held = pointerType === "touch" && isBeside(target) ? { x, y, since: performance.now() } : undefined;
		};
		const move = ({ clientX, clientY }: PointerEvent) => {
			if (held && Math.hypot(clientX - held.x, clientY - held.y) > STRAY) held = undefined;
		};
		const up = () => {
			const at = held;
			held = undefined;
			if (at && performance.now() - at.since >= LONG_PRESS) window.setTimeout(() => open(at.x, at.y), AFTER_CLICK);
		};
		const cancel = () => {
			held = undefined;
		};
		document.addEventListener("pointerdown", remember, true);
		document.addEventListener("contextmenu", asked);
		document.addEventListener("keydown", keyed);
		document.addEventListener("pointerdown", down);
		document.addEventListener("pointermove", move);
		document.addEventListener("pointerup", up);
		document.addEventListener("pointercancel", cancel);
		return () => {
			document.removeEventListener("pointerdown", remember, true);
			document.removeEventListener("contextmenu", asked);
			document.removeEventListener("keydown", keyed);
			document.removeEventListener("pointerdown", down);
			document.removeEventListener("pointermove", move);
			document.removeEventListener("pointerup", up);
			document.removeEventListener("pointercancel", cancel);
		};
	}, [onOpenChange]);
	return (
		<Popover.Root modal={false} popup={popup}>
			<Popover.Portal>
				<Popover.Positioner
					align="start"
					anchor={at && { getBoundingClientRect: () => at }}
					collisionAvoidance={{ side: "shift", align: "shift", fallbackAxisSide: "none" }}
					collisionPadding={8}
					side="bottom"
					sideOffset={2}
				>
					<Popover.Popup
						aria-label={title}
						className={styles.popup}
						data-wizards-bar-menu=""
						finalFocus={(how) => how === "keyboard" && focusable(before.current)}
						onKeyDown={walk}
					>
						<Content isNarrow={window.matchMedia(NARROW).matches} onLeave={() => onOpenChange(false)} />
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}
