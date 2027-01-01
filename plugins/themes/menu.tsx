// A menu of its own for Pi Roam's sidebar, on a right click or a long press beside the rows: what a person most often
// changes about the page, each at once and with the menu still open. What takes room opens beside it. All of it is in the settings (`settings.tsx`).

import { CheckIcon, ErrorLine, Popover, useMessages, usePopup, useRegistry } from "@earendil-works/pi-roam/v1/web";
import { MeModalRoute, Theme as Scheme } from "@earendil-works/pi-roam/v1/web/chrome";
import { openModalRoute } from "@earendil-works/pi-roam/v1/web/kit";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { FontList, useFontName } from "./font-choice.tsx";
import { Monitor, Moon, Sun } from "./icons.tsx";
import { Choices } from "./kit/choices.tsx";
import { ColorField, type ColorWords } from "./kit/color-field.tsx";
import { CHOICES, type Choice, Look, Own, STYLES, Style } from "./kit/look.ts";
import { type OwnColors, ownTheme } from "./kit/own.ts";
import { SIDEBAR, ThemeRows } from "./kit/places.ts";
import { Beside, Instead, Opening, walk } from "./kit/popup.tsx";
import { useAskedDark } from "./kit/scheme.ts";
import styles from "./kit/settings.module.css";
import { useSlowPreference } from "./kit/slow-set.ts";
import { THEMES, type Theme } from "./kit/themes.ts";
import { PI_TOKENS } from "./kit/tokens.ts";
import { messages } from "./messages.ts";
import { FontChoice, SCHEMES, SECTION } from "./preference.ts";

export const useColorWords = (): ColorWords => {
	const { t } = useMessages(messages);
	return { pickColor: (name) => t("pickColor", name), badColor: t("badColor"), clearColor: t("clearColor") };
};

const SCHEME_ICONS = { system: Monitor, light: Sun, dark: Moon } as const;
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
	target.closest("[data-coding-item]") === null;

const focusable = (one: Element | null) =>
	one instanceof HTMLElement && one !== document.body && one.isConnected ? one : false;

/** Opens at the pointer; a row keeps its own menu. */
export function BarMenu() {
	const [at, setAt] = useState<DOMRect>();
	const popup = usePopup();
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
	const { t } = useMessages(messages);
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
						aria-label={t("themes")}
						className={styles.popup}
						data-wizards-bar-menu=""
						finalFocus={(how) => how === "keyboard" && focusable(before.current)}
						onKeyDown={walk}
					>
						<ThemeMenu onLeave={() => onOpenChange(false)} />
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}

const collapse = () => document.querySelector<HTMLElement>(`${SIDEBAR} [data-coding-rail-collapse]`);

/** Too narrow for a second popup beside the menu. */
const NARROW = "(width < 40rem)";

/** Light, dark or as the system. */
function SchemeChoice() {
	const { t } = useMessages(messages);
	return (
		<Choices
			label={(value) => t(value)}
			layout="icons"
			mark={(value) => {
				const Icon = SCHEME_ICONS[value];
				return <Icon aria-hidden="true" size={16} />;
			}}
			options={SCHEMES}
			preference={Scheme}
			title={t("scheme")}
		/>
	);
}

/** Every theme as a dot. `own`: a person's own colors while they change. */
function ColorDots({ own, onPress }: { readonly own?: OwnColors; readonly onPress?: (value: Choice) => void }) {
	const { t } = useMessages(messages);
	const isDark = useAskedDark();
	const [saved] = usePreference(Own);
	return (
		<Choices
			label={(value) => t(value)}
			layout="dots"
			onPress={onPress}
			options={CHOICES}
			picture={(value) => <span className={styles.dot} style={dotOf(value, own ?? saved, isDark)} />}
			preference={Look}
			title={t("colors")}
		/>
	);
}

export function StyleRow({ onShow }: { readonly onShow?: (() => void) | undefined }) {
	const { t } = useMessages(messages);
	const [style] = usePreference(Style);
	return <Opening content={<StyleList />} onShow={onShow} piece="style" title={t("style")} value={t(style)} />;
}

export function StyleInstead({ onBack }: { readonly onBack: () => void }) {
	const { t } = useMessages(messages);
	return (
		<Instead onBack={onBack} piece="style" title={t("style")}>
			<StyleList />
		</Instead>
	);
}

function StyleList() {
	const { t } = useMessages(messages);
	return <Choices label={(value) => t(value)} layout="list" options={STYLES} preference={Style} title={t("style")} />;
}

export function FontRow({ onShow }: { readonly onShow?: (() => void) | undefined }) {
	const { t } = useMessages(messages);
	const [font] = usePreference(FontChoice);
	const nameOf = useFontName();
	return <Opening content={<FontList />} onShow={onShow} piece="font" title={t("font")} value={nameOf(font)} />;
}

export function FontInstead({ onBack }: { readonly onBack: () => void }) {
	const { t } = useMessages(messages);
	return (
		<Instead onBack={onBack} piece="font" title={t("font")}>
			<FontList />
		</Instead>
	);
}

/** Style, background and font, and the way to all of it in the settings. */
function Rows({
	onLeave,
	onShow,
}: {
	readonly onLeave: () => void;
	/** Shows a piece another way than beside the menu. */
	readonly onShow?: ((piece: string) => void) | undefined;
}) {
	const { t } = useMessages(messages);
	const go = () => {
		onLeave();
		openModalRoute(MeModalRoute, [SECTION]);
	};
	return (
		<>
			{useRegistry(ThemeRows)?.map(({ piece, component: Row }) => (
				<Row key={piece} onLeave={onLeave} onShow={onShow && (() => onShow(piece))} />
			))}
			<hr />
			<button className={styles.entry} data-wizards-pick="all" onClick={go} type="button">
				{t("all")}
			</button>
		</>
	);
}

/** In the menu of the person at the top of the sidebar: light and dark, the colors, and the rest of the theme beside it. */
export function PersonThemes({ onLeave }: { readonly onLeave: () => void }) {
	const { t } = useMessages(messages);
	return (
		<div className={styles.rows}>
			<SchemeChoice />
			<ColorDots />
			<Opening content={<Rows onLeave={onLeave} />} piece="themes" title={t("themes")} />
		</div>
	);
}

function ThemeMenu({ onLeave }: { readonly onLeave: () => void }) {
	const { t } = useMessages(messages);
	const [own, setOwn, problem] = useSlowPreference(Own);
	const rows = useRegistry(ThemeRows);
	const words = useColorWords();
	const [isNarrow] = useState(() => window.matchMedia(NARROW).matches);
	/** Shown in place of the menu where it is narrow. */
	const [shown, setShown] = useState<string>();
	const colors = useRef<HTMLDivElement>(null);
	const ownColor = usePopup();
	const [hasNames, setHasNames] = useState(
		() => document.querySelector(SIDEBAR)?.hasAttribute("data-collapsed") === false,
	);
	const ownPiece = {
		title: t("own"),
		content: (
			<>
				<ColorField
					label={t("mainColor")}
					onChange={(main) => setOwn({ ...own, main })}
					value={own.main}
					words={words}
				/>
				<ErrorLine text={problem} />
			</>
		),
	};
	const onBack = () => setShown(undefined);
	if (shown === "own")
		return (
			<Instead onBack={onBack} piece="own" title={ownPiece.title}>
				{ownPiece.content}
			</Instead>
		);
	const Shown = rows?.find(({ piece }) => piece === shown)?.instead;
	if (Shown) return <Shown onBack={onBack} onLeave={onLeave} />;
	return (
		<div className={styles.menu}>
			{collapse() === null ? null : (
				<>
					<button
						aria-checked={hasNames}
						className={styles.entry}
						data-wizards-pick="names"
						onClick={() => {
							collapse()?.click();
							setHasNames(!hasNames);
						}}
						role="menuitemcheckbox"
						type="button"
					>
						{t("names")}
						{hasNames ? <CheckIcon /> : null}
					</button>
					<hr />
				</>
			)}
			<SchemeChoice />
			<div ref={colors}>
				<ColorDots
					onPress={(value) => {
						if (value !== "own") return;
						if (isNarrow) setShown("own");
						else ownColor.onOpenChange(true);
					}}
					own={own}
				/>
			</div>
			<Popover.Root modal={false} popup={ownColor}>
				<Beside anchor={colors} piece="own" title={ownPiece.title}>
					{ownPiece.content}
				</Beside>
			</Popover.Root>
			<Rows onLeave={onLeave} onShow={isNarrow ? setShown : undefined} />
		</div>
	);
}

/** A theme as a dot of its ground and its accent. */
function dotOf(choice: Choice, own: OwnColors, isDark: boolean): CSSProperties {
	const pi = PI_TOKENS[isDark ? 1 : 0];
	const theme: Theme | undefined = choice === "pi" ? undefined : choice === "own" ? ownTheme(own) : THEMES[choice];
	const { background, accent } =
		theme === undefined
			? {
					background: pi["semantic-color-background-canvas"],
					accent: pi["semantic-color-background-fill-selected"],
				}
			: (theme.ground ?? theme.light);
	return { background: `linear-gradient(135deg, ${accent} 50%, ${background} 50%)` };
}
