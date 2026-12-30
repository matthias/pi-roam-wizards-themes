// A menu of its own for Pi Roam's sidebar, on a right click or a long press beside the rows: what a person most often
// changes about the page, each at once and with the menu still open. What takes room opens beside it. All of it is in the settings (`settings.tsx`).

import {
	AddIcon,
	ArrowBackIcon,
	CheckIcon,
	ChevronRightIcon,
	ErrorLine,
	Popover,
	useMessages,
	usePopup,
} from "@earendil-works/pi-roam/v1/web";
import { MeModalRoute, Theme as Scheme } from "@earendil-works/pi-roam/v1/web/chrome";
import { openModalRoute } from "@earendil-works/pi-roam/v1/web/kit";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import {
	type CSSProperties,
	type KeyboardEvent as KeyPress,
	type ReactNode,
	type RefObject,
	useEffect,
	useRef,
	useState,
} from "react";
import { BackgroundChoice, useBackgroundName } from "./background-settings.tsx";
import { Choices } from "./choices.tsx";
import { usePlaceName } from "./city/city-fields.tsx";
import { ColorField } from "./color-field.tsx";
import { FontList, SizeStepper, useFontName } from "./font-choice.tsx";
import { SIDEBAR } from "./frame.ts";
import { Monitor, Moon, Sun } from "./icons.tsx";
import { messages } from "./messages.ts";
import { type OwnColors, ownTheme } from "./own.ts";
import {
	Background,
	CHOICES,
	type Choice,
	CityChoice,
	FontChoice,
	FontSize,
	Look,
	MAKE,
	Own,
	SCHEMES,
	SECTION,
	STYLES,
	Style,
} from "./preference.ts";
import { useAskedDark } from "./scheme.ts";
import styles from "./settings.module.css";
import { useSlowPreference } from "./slow-set.ts";
import { THEMES, type Theme } from "./themes.ts";
import { PI_TOKENS } from "./tokens.ts";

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

type Piece = "own" | "style" | "background" | "font" | "themes";
type Pieces = Readonly<
	Record<"style" | "background" | "font", { readonly title: string; readonly content: ReactNode }>
>;

const focus = (row: HTMLElement | null) => row?.focus();

/** Too narrow for a second popup beside the menu. */
const NARROW = "(width < 40rem)";

/** Cards in a row of the backgrounds. */
const ACROSS = 4;

/** Up and down go from row to row, as in Pi Roam's own menus; in a row left and right change the choice, as ever. */
export function walk(event: KeyPress<HTMLElement>): void {
	const { currentTarget: menu, target, key } = event;
	// What a popup beside the menu was asked arrives here too.
	if (!(target instanceof HTMLElement && menu.contains(target))) return;
	const isRadio = target instanceof HTMLInputElement && target.type === "radio";
	if (key === "Enter" && isRadio) target.click();
	const steps = [...(target.closest(`.${styles.stepper}`)?.querySelectorAll<HTMLElement>("button") ?? [])];
	if (steps.length > 0 && key === "ArrowLeft") steps[0]?.focus();
	if (steps.length > 0 && key === "ArrowRight") steps.at(-1)?.focus();
	const by = key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0;
	if (by === 0 || (target instanceof HTMLInputElement && target.type === "color")) return;
	const group = isRadio ? target.closest("[role=radiogroup]") : null;
	if (group?.querySelector(`.${styles.line}`)) return;
	event.preventDefault();
	const cards = [...(group?.querySelectorAll<HTMLInputElement>(`.${styles.small} input`) ?? [])];
	const next = cards[cards.indexOf(target as HTMLInputElement) + by * ACROSS];
	if (next !== undefined) {
		next.focus();
		next.click();
		return;
	}
	const stops = [
		...menu.querySelectorAll<HTMLElement>(
			`button:not(.${styles.stepper} button + button, .${styles.stepper} output ~ button), input:not([type=radio]), input:checked`,
		),
	];
	stops.at((stops.indexOf(steps[0] ?? target) + by) % stops.length)?.focus();
}

/** Light, dark or as the system. */
export function SchemeChoice() {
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
export function ColorDots({ own, onPress }: { readonly own?: OwnColors; readonly onPress?: (value: Choice) => void }) {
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

/** A menu keeps the size it opened in, so nothing moves away under the pointer. */
export function useSteadyZoom(): number {
	const [size] = usePreference(FontSize);
	const [opened] = useState(size);
	return opened / size;
}

/** What takes room, and so opens beside the menu. */
function usePieces(onLeave: () => void) {
	const { t } = useMessages(messages);
	const isDark = useAskedDark();
	const [background] = usePreference(Background);
	const [city] = usePreference(CityChoice);
	const nameOfPlace = usePlaceName();
	const go = (...piece: string[]) => {
		onLeave();
		openModalRoute(MeModalRoute, [SECTION, ...piece]);
	};
	const pieces: Pieces = {
		style: {
			title: t("style"),
			content: (
				<Choices label={(value) => t(value)} layout="list" options={STYLES} preference={Style} title={t("style")} />
			),
		},
		background: {
			title: t("background"),
			content: (
				<BackgroundChoice isDark={isDark} layout="small">
					{background === "city" ? (
						<button className={styles.entry} data-wizards-pick="place" onClick={() => go()} type="button">
							{t("place")}
							<span className={styles.value}>{nameOfPlace(city)}</span>
						</button>
					) : null}
					<button className={styles.entry} data-wizards-pick="make" onClick={() => go(MAKE)} type="button">
						{t("make")}
						<AddIcon />
					</button>
				</BackgroundChoice>
			),
		},
		font: { title: t("font"), content: <FontList /> },
	};
	return { pieces, go };
}

/** Style, background, font and size, and the way to all of it in the settings. */
function ThemeRows({
	onLeave,
	onShow,
	zoom,
}: {
	readonly onLeave: () => void;
	/** Shows a piece another way than beside the menu. */
	readonly onShow?: (piece: Piece) => void;
	readonly zoom: number;
}) {
	const { t } = useMessages(messages);
	const { pieces, go } = usePieces(onLeave);
	const [style] = usePreference(Style);
	const [font] = usePreference(FontChoice);
	const [background] = usePreference(Background);
	const nameOfFont = useFontName();
	const nameOfBackground = useBackgroundName();
	const opening = (piece: keyof Pieces, value: string) => (
		<Opening {...pieces[piece]} onShow={onShow && (() => onShow(piece))} piece={piece} value={value} zoom={zoom} />
	);
	return (
		<>
			{opening("style", t(style))}
			{opening("background", nameOfBackground(background))}
			{opening("font", nameOfFont(font))}
			<SizeStepper />
			<hr />
			<button className={styles.entry} data-wizards-pick="all" onClick={() => go()} type="button">
				{t("all")}
			</button>
		</>
	);
}

/** The row of another menu that opens the choices about the theme beside it. */
export function ThemesOpening({ onLeave, zoom }: { readonly onLeave: () => void; readonly zoom: number }) {
	const { t } = useMessages(messages);
	return (
		<Opening content={<ThemeRows onLeave={onLeave} zoom={zoom} />} piece="themes" title={t("themes")} zoom={zoom} />
	);
}

function ThemeMenu({ onLeave }: { readonly onLeave: () => void }) {
	const { t } = useMessages(messages);
	const [own, setOwn, problem] = useSlowPreference(Own);
	const { pieces } = usePieces(onLeave);
	const zoom = useSteadyZoom();
	const [isNarrow] = useState(() => window.matchMedia(NARROW).matches);
	/** Shown in place of the menu where it is narrow. */
	const [shown, setShown] = useState<Piece>();
	const colors = useRef<HTMLDivElement>(null);
	const ownColor = usePopup();
	const [hasNames, setHasNames] = useState(
		() => document.querySelector(SIDEBAR)?.hasAttribute("data-collapsed") === false,
	);
	const ownPiece = {
		title: t("own"),
		content: (
			<>
				<ColorField label={t("mainColor")} onChange={(main) => setOwn({ ...own, main })} value={own.main} />
				<ErrorLine text={problem} />
			</>
		),
	};
	if (shown !== undefined && shown !== "themes") {
		const { title, content } = shown === "own" ? ownPiece : pieces[shown];
		return (
			<div className={styles.menu} data-wizards-flyout={shown} style={{ zoom }}>
				<button
					className={`${styles.entry} ${styles.back}`}
					data-wizards-pick="back"
					onClick={() => setShown(undefined)}
					ref={focus}
					type="button"
				>
					<ArrowBackIcon />
					{title}
				</button>
				{content}
			</div>
		);
	}
	return (
		<div className={styles.menu} style={{ zoom }}>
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
				<Beside anchor={colors} piece="own" title={ownPiece.title} zoom={zoom}>
					{ownPiece.content}
				</Beside>
			</Popover.Root>
			<ThemeRows onLeave={onLeave} onShow={isNarrow ? setShown : undefined} zoom={zoom} />
		</div>
	);
}

/** A row that opens a choice, and says what is chosen. It opens the choice beside the menu; with `onShow` it is shown another way. */
function Opening({
	piece,
	title,
	value,
	content,
	zoom,
	onShow,
}: {
	readonly piece: Piece;
	readonly title: string;
	readonly value?: string;
	readonly content: ReactNode;
	readonly zoom: number;
	readonly onShow?: (() => void) | undefined;
}) {
	const popup = usePopup();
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
			<Beside onClose={() => popup.onOpenChange(false)} piece={piece} title={title} zoom={zoom}>
				{content}
			</Beside>
		</Popover.Root>
	);
}

/** A row of this menu itself, where left and right have nothing to do. */
const isRow = (target: EventTarget, menu: Element) =>
	target instanceof Element && menu.contains(target) && target.classList.contains(styles.entry ?? "");

/** The popup of a row. It stays open while a person tries things. */
function Beside({
	piece,
	title,
	zoom,
	anchor,
	onClose,
	children,
}: {
	readonly piece: Piece;
	readonly title: string;
	readonly zoom: number;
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
							event.currentTarget.querySelector(`.${styles.line}`) !== null ||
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
					<div className={`${styles.menu} ${styles.beside}`} style={{ zoom }}>
						{children}
					</div>
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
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
