// The small menus on the sidebar: rows, some of which open a choice beside them. The rows of one menu can come from several
// plugins, which share no classes, so what the menu has to know of a row is marked with data attributes.

import { ArrowBackIcon, ChevronRightIcon, Popover, usePopup } from "@earendil-works/pi-roam/v1/web";
import { type KeyboardEvent as KeyPress, type ReactNode, type RefObject, useCallback, useMemo } from "react";
import { SIDEBAR } from "./places.ts";
import styles from "./settings.module.css";

/** Cards in a row of the backgrounds. */
const ACROSS = 4;

/** Up and down go from row to row, as in Pi Roam's own menus; in a row left and right change the choice, as ever. */
export function walk(event: KeyPress<HTMLElement>): void {
	const { currentTarget: menu, target, key } = event;
	// What a popup beside the menu was asked arrives here too.
	if (!(target instanceof HTMLElement && menu.contains(target))) return;
	const isRadio = target instanceof HTMLInputElement && target.type === "radio";
	if (key === "Enter" && isRadio) target.click();
	const by = key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0;
	if (by === 0 || (target instanceof HTMLInputElement && target.type === "color")) return;
	const group = isRadio ? target.closest<HTMLElement>("[role=radiogroup]") : null;
	if (group?.dataset.wizardsLayout === "list") return;
	event.preventDefault();
	const cards = group?.dataset.wizardsLayout === "small" ? [...group.querySelectorAll<HTMLInputElement>("input")] : [];
	const next = cards[cards.indexOf(target as HTMLInputElement) + by * ACROSS];
	if (next !== undefined) {
		next.focus();
		next.click();
		return;
	}
	const stops = [...menu.querySelectorAll<HTMLElement>("button, input:not([type=radio]), input:checked")];
	stops.at((stops.indexOf(target) + by) % stops.length)?.focus();
}

/** Stays open when a row of it presses one of Pi Roam's own buttons in the sidebar. */
export function useStayingPopup(): ReturnType<typeof usePopup> {
	const popup = usePopup();
	const { onOpenChange } = popup;
	const change = useCallback<typeof onOpenChange>(
		(next, details) => {
			const event = details?.event;
			const isOurs =
				event?.isTrusted === false && event.target instanceof Element && event.target.closest(SIDEBAR) !== null;
			if (next || !isOurs) onOpenChange(next, details);
		},
		[onOpenChange],
	);
	return useMemo(() => ({ ...popup, onOpenChange: change }), [popup, change]);
}

/** A row that opens a choice, and says what is chosen. It opens the choice beside the menu; with `onShow` it is shown another way. */
export function Opening({
	piece,
	title,
	value,
	content,
	onShow,
}: {
	readonly piece: string;
	readonly title: string;
	readonly value?: string;
	readonly content: ReactNode;
	readonly onShow?: (() => void) | undefined;
}) {
	const popup = useStayingPopup();
	const row = (
		<>
			{title}
			{value === undefined ? null : <span className={styles.value}>{value}</span>}
			<ChevronRightIcon />
		</>
	);
	if (onShow)
		return (
			<button className={styles.entry} data-wizards-pick={piece} onClick={onShow} type="button">
				{row}
			</button>
		);
	return (
		<Popover.Root modal={false} popup={popup}>
			<Popover.Trigger
				render={
					<button
						className={styles.entry}
						data-wizards-pick={piece}
						onKeyDown={({ key }) => {
							if (key === "ArrowRight") popup.onOpenChange(true);
						}}
						type="button"
					/>
				}
			>
				{row}
			</Popover.Trigger>
			<Beside onClose={() => popup.onOpenChange(false)} piece={piece} title={title}>
				{content}
			</Beside>
		</Popover.Root>
	);
}

/** A row of this menu itself, where left and right have nothing to do. */
const isRow = (target: EventTarget, menu: Element) =>
	target instanceof Element && menu.contains(target) && target.hasAttribute("data-wizards-pick");

/** The popup of a row. It stays open while a person tries things. */
export function Beside({
	piece,
	title,
	anchor,
	onClose,
	children,
}: {
	readonly piece: string;
	readonly title: string;
	readonly anchor?: RefObject<HTMLElement | null>;
	readonly onClose?: () => void;
	readonly children: ReactNode;
}) {
	return (
		<Popover.Portal>
			<Popover.Positioner
				align="start"
				anchor={anchor}
				collisionAvoidance={{ side: "flip", align: "shift", fallbackAxisSide: "none" }}
				collisionPadding={8}
				side="right"
				sideOffset={8}
			>
				<Popover.Popup
					aria-label={title}
					className={styles.popup}
					data-wizards-flyout={piece}
					onKeyDown={(event) => {
						const isList =
							event.currentTarget.querySelector("[data-wizards-layout=list]") !== null ||
							(piece === "themes" && isRow(event.target, event.currentTarget));
						if (event.key !== "ArrowLeft" || !isList) {
							walk(event);
							return;
						}
						// Back to the menu, where left has nothing else to do.
						event.preventDefault();
						onClose?.();
					}}
				>
					<div className={`${styles.menu} ${styles.beside}`}>{children}</div>
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	);
}

const focus = (row: HTMLElement | null) => row?.focus();

/** A choice shown in place of the menu where there is no room beside it. */
export function Instead({
	piece,
	title,
	onBack,
	children,
}: {
	readonly piece: string;
	readonly title: string;
	readonly onBack: () => void;
	readonly children: ReactNode;
}) {
	return (
		<div className={styles.menu} data-wizards-flyout={piece}>
			<button
				className={`${styles.entry} ${styles.back}`}
				data-wizards-pick="back"
				onClick={onBack}
				ref={focus}
				type="button"
			>
				<ArrowBackIcon />
				{title}
			</button>
			{children}
		</div>
	);
}
