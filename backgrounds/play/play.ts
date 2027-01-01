// The play mode: "p" and "i" typed quickly start it, Escape ends it. While it runs it is in front of the page and takes all
// that is pressed, so nothing in the page is opened or changed by accident. Nothing is left when it ends, and it ends by
// itself whenever the page may need the person: `isOver`.

import type { Palette } from "../glass.ts";
import type { SceneName } from "../scenes.ts";
import { arcade } from "./arcade.ts";
import { fishing } from "./fishing.ts";
import { letters } from "./letters.ts";
import { race } from "./race.ts";
import { rockets } from "./rockets.ts";
import { snow } from "./snow.ts";
import { beneath, type Key, type Play, type Pointer } from "./stage.ts";
import type { Thing } from "./things.ts";
import { whale } from "./whale.ts";

/** Milliseconds from the first letter to the second. */
const QUICK = 400;
/** It ends when the mouse has rested this long. */
const REST = 4 * 60_000;
const MOST_PIXELS = 3_000_000;
const STILL = "(prefers-reduced-motion: reduce)";
const MOUSE = "(hover: hover) and (pointer: fine)";
const WRITES = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], .xterm';
const OPEN = '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], dialog[open]';
/** Where a letter chooses something. */
const CHOOSES = ["combobox", "listbox", "option", "menu", "menubar", "menuitem", "grid", "treegrid", "tree"]
	.map((role) => `[role^="${role}"]`)
	.join();
const PRESSED = 'button, a, input, textarea, select, [role="button"], [role="option"], tr, li, article, label';

const PLAYS: Partial<Record<SceneName, (open: (thing: Thing) => void) => Play>> = {
	sky: whale,
	arcade,
	road: race,
	reef: fishing,
	mountains: snow,
	letters,
	newyear: () => rockets(),
};

/** Each background has a game of its own, or none. */
export const hasGame = (scene: SceneName | undefined): scene is SceneName => scene !== undefined && scene in PLAYS;

const isWriting = (event: Event) => {
	const [on] = event.composedPath();
	return on instanceof Element && (on.closest(WRITES) !== null || (on as HTMLElement).isContentEditable);
};
const isChoosing = ([on]: readonly EventTarget[]) => on instanceof Element && on.closest(CHOOSES) !== null;
/** Requests in a conversation that still wait for the person: those that are answered have nothing to press. */
const ASKS = "[data-reveal-border] :is(button, input, textarea):not(:disabled)";
const isAsked = () => document.querySelector(ASKS) !== null;
const isOverlayOpen = () => [...document.querySelectorAll(OPEN)].some((one) => one.checkVisibility());

/** Calls `asked` each time someone types "pi" quickly, outside of anything one writes or chooses in. */
export function whenAsked(asked: () => void): () => void {
	let first = Number.NEGATIVE_INFINITY;
	const listen = (event: KeyboardEvent) => {
		const isPlain = !(event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.isComposing);
		const letter = isPlain && !event.repeat && !isWriting(event) ? event.key.toLowerCase() : "";
		const isFree = () => !(isChoosing(event.composedPath()) || isOverlayOpen() || isAsked());
		if (letter === "i" && event.timeStamp - first <= QUICK && isFree()) asked();
		first = letter === "p" && isFree() ? event.timeStamp : Number.NEGATIVE_INFINITY;
	};
	window.addEventListener("keydown", listen, true);
	return () => window.removeEventListener("keydown", listen, true);
}

export const mayPlay = () => !window.matchMedia(STILL).matches && window.matchMedia(MOUSE).matches;

/** Milliseconds between two looks at whether the page needs the person. */
const LOOK = 250;
/** It ends when the window has not been in front this long, or when nothing has been drawn this long although it is. */
const AWAY = 30_000;
const STUCK = 3000;
/** Milliseconds a page that the game opened may take to change the address. */
const OPENS = 3000;
/** Milliseconds the way out is shown. */
const HINT = 4000;
/** What must not get through to the page. */
const INPUT = [
	"pointerdown pointermove pointerup pointercancel pointerover pointerout mousedown mousemove mouseup mouseover mouseout",
	"click dblclick auxclick contextmenu touchstart touchmove touchend touchcancel wheel",
	"dragstart dragenter dragover dragleave drop beforeinput input paste cut",
]
	.join(" ")
	.split(" ");
/** Keys that do something in a page. All others stay the browser's and the system's. */
const ACTS = /^(.|Enter|Tab|Arrow\w+|Page\w+|Home|End|Delete|Backspace|ContextMenu|Escape)$/u;

/** By where they are on the keyboard, so that A and D are beside each other on all of them. */
const KEYS: Readonly<Record<string, Key>> = {
	ArrowLeft: "left",
	KeyA: "left",
	ArrowRight: "right",
	KeyD: "right",
	Space: "space",
};
const hintOf = ({ key }: Play): string => {
	const space = document.documentElement.lang.startsWith("de") ? "Leertaste" : "Space";
	return key === undefined ? "Esc" : `← → ${space} · Esc`;
};

/** The Escape that ended the game does nothing else, however long it is held. */
function untilReleased(): void {
	const released = new AbortController();
	const always = { signal: released.signal, capture: true } as const;
	const hold = (event: KeyboardEvent) => {
		if (event.key === "Escape" && (event.repeat || event.type === "keyup")) {
			event.preventDefault();
			event.stopImmediatePropagation();
		}
		if (!event.repeat) released.abort();
	};
	window.addEventListener("keydown", hold, always);
	window.addEventListener("keyup", hold, always);
}

/** Plays until the returned function is called; `ended` is called once it is over by itself. */
export function play(scene: SceneName, palette: Palette, ended: () => void): () => void {
	const focused = document.activeElement;
	const cover = document.createElement("div");
	cover.dataset.wizardsPlay = scene;
	cover.setAttribute("aria-hidden", "true");
	Object.assign(cover.style, {
		position: "fixed",
		inset: "0",
		zIndex: "2147483000",
		pointerEvents: "auto",
		touchAction: "none",
		userSelect: "none",
		cursor: "default",
		overflow: "hidden",
	});
	const layer = document.createElement("canvas");
	Object.assign(layer.style, { position: "absolute", insetBlockStart: "0", insetInlineStart: "0" });
	const hint = document.createElement("span");
	Object.assign(hint.style, {
		position: "absolute",
		insetBlockStart: "8px",
		insetInlineStart: "50%",
		translate: "-50%",
		padding: "2px 8px",
		borderRadius: "6px",
		font: "500 12px ui-sans-serif, system-ui, sans-serif",
		color: palette.isDark ? "#ffffff" : "#1c1c1c",
		background: palette.isDark ? "#1c1c1c" : "#ffffff",
	});
	cover.append(layer, hint);

	const over = new AbortController();
	const { signal } = over;
	const timers: number[] = [];
	let game: Play | undefined;
	let frame: number | undefined;
	const stop = () => {
		if (signal.aborted) return;
		// The page is given back first, whatever else goes wrong.
		over.abort();
		cover.remove();
		if (frame !== undefined) cancelAnimationFrame(frame);
		for (const timer of timers) window.clearInterval(timer);
		if (focused instanceof HTMLElement && focused.isConnected && document.activeElement !== focused)
			focused.focus({ preventScroll: true });
		try {
			game?.end?.();
		} catch (error) {
			console.error(error);
		}
	};
	const finish = () => {
		if (signal.aborted) return;
		stop();
		ended();
	};
	/** Runs a part of the game; one that fails is over. */
	const safely = (part: () => void) => {
		try {
			part();
		} catch (error) {
			console.error(error);
			finish();
		}
	};

	/** The page the game is played over. It ends when that changes, except by the game itself. */
	let { href } = window.location;
	let opened = Number.NEGATIVE_INFINITY;
	let isOpening = false;
	const open = ({ element }: Thing) => {
		opened = performance.now();
		isOpening = true;
		try {
			element.click();
		} finally {
			isOpening = false;
		}
	};

	const stage = { width: 0, height: 0, palette };
	const pen = layer.getContext("2d")!;
	const fit = () => {
		stage.width = window.innerWidth;
		stage.height = window.innerHeight;
		const pixel = typeof game?.pixel === "function" ? game.pixel(stage.height) : game?.pixel;
		const scale = pixel
			? 1 / pixel
			: Math.min(window.devicePixelRatio, 2, Math.sqrt(MOST_PIXELS / (stage.width * stage.height)));
		layer.width = Math.ceil(stage.width * scale);
		layer.height = Math.ceil(stage.height * scale);
		layer.style.width = `${layer.width / scale}px`;
		layer.style.height = `${layer.height / scale}px`;
		layer.style.imageRendering = pixel ? "pixelated" : "auto";
		pen.setTransform(scale, 0, 0, scale, 0, 0);
	};
	let last: number | undefined;
	let moved = performance.now();
	let drawn = moved;
	const draw = (now: number) => {
		frame = requestAnimationFrame(draw);
		// A faster screen gets no more than 60 pictures a second.
		if (last !== undefined && now - last < 12) return;
		safely(() => {
			game?.step(Math.min(0.05, last === undefined ? 0 : (now - last) / 1000), stage);
			pen.clearRect(0, 0, stage.width, stage.height);
			game?.draw(pen, stage);
		});
		last = now;
		drawn = performance.now();
	};
	const follow = () => {
		if (frame !== undefined) cancelAnimationFrame(frame);
		frame = last = undefined;
		drawn = performance.now();
		if (!document.hidden) frame = requestAnimationFrame(draw);
	};
	safely(() => {
		game = PLAYS[scene]!(open);
		hint.textContent = hintOf(game);
		fit();
		document.body.append(cover);
		follow();
	});

	/** Whether the page has to be given back without being asked. */
	let away: number | undefined;
	const isOver = () => {
		const now = performance.now();
		if (now - opened < OPENS) href = window.location.href;
		away = document.hasFocus() && !document.hidden ? undefined : (away ?? now);
		return (
			now - moved > REST ||
			(away !== undefined && now - away > AWAY) ||
			(!document.hidden && now - drawn > STUCK && away === undefined) ||
			window.location.href !== href ||
			isAsked() ||
			!cover.isConnected ||
			isOverlayOpen()
		);
	};
	if (!signal.aborted)
		timers.push(
			window.setInterval(() => {
				if (isOver()) finish();
			}, LOOK),
			window.setTimeout(() => {
				hint.style.transition = "opacity 400ms";
				hint.style.opacity = "0";
			}, HINT),
		);

	const always = { signal, capture: true, passive: false } as const;
	let from: (Pointer & { readonly at: number }) | undefined;
	const move = ({ clientX: x, clientY: y, timeStamp }: PointerEvent) => {
		moved = performance.now();
		const way = from === undefined ? 0 : Math.hypot(x - from.x, y - from.y);
		const speed = from === undefined ? 0 : (way / Math.max(4, timeStamp - from.at)) * 1000;
		const to = { x, y, speed, at: timeStamp };
		game?.move?.(to, from ?? to);
		from = to;
	};
	const press = ({ clientX: x, clientY: y }: PointerEvent) => {
		moved = performance.now();
		const on = beneath(() => document.elementFromPoint(x, y)) ?? document.body;
		game?.press?.(x, y, (on.closest(PRESSED) ?? on).getBoundingClientRect());
	};
	const down = new Map<string, Key>();
	const useKey = ({ code, type, repeat, metaKey, ctrlKey, altKey }: KeyboardEvent) => {
		const key = KEYS[code];
		if (key === undefined || repeat) return;
		moved = performance.now();
		if (type === "keyup") {
			if (!down.delete(code) || [...down.values()].includes(key)) return;
		} else if (type !== "keydown" || metaKey || ctrlKey || altKey) return;
		else down.set(code, key);
		game?.key?.(key, type === "keydown");
	};
	/** A window that is not in front does not hear when a key is let go. */
	const release = () => {
		game?.cancel?.();
		for (const key of new Set(down.values())) game?.key?.(key, false);
		down.clear();
	};
	const take = (event: Event) => {
		// The click of the game itself is for the page.
		if (isOpening) return;
		event.stopImmediatePropagation();
		// With a key held the wheel is the browser's zoom.
		if (event.cancelable && !(event instanceof WheelEvent && event.ctrlKey)) event.preventDefault();
		// Who touches the screen may have no Escape key.
		if (event.type === "touchend") finish();
		if (!(event instanceof PointerEvent)) return;
		if (event.type === "pointermove" && event.pointerType === "mouse")
			safely(() => {
				// Let go where no one could hear it.
				if (event.buttons === 0) game?.cancel?.();
				move(event);
			});
		if (event.type === "pointerup" && event.button === 0) safely(() => game?.release?.());
		if (event.type === "pointercancel") game?.cancel?.();
		if (event.type !== "pointerdown") return;
		if (event.pointerType !== "touch" && event.button === 0) safely(() => press(event));
	};
	for (const type of INPUT) window.addEventListener(type, take, always);
	for (const type of ["keydown", "keypress", "keyup"])
		window.addEventListener(
			type,
			(event) => {
				const { key, metaKey, ctrlKey, altKey, isComposing } = event as KeyboardEvent;
				event.stopImmediatePropagation();
				if (!(metaKey || ctrlKey || altKey) && ACTS.test(key)) event.preventDefault();
				safely(() => useKey(event as KeyboardEvent));
				if (type !== "keydown" || key !== "Escape" || isComposing) return;
				// Held down it does nothing more.
				if ((event as KeyboardEvent).repeat || game?.cancel?.()) return;
				finish();
				untilReleased();
			},
			always,
		);
	window.addEventListener("resize", () => safely(fit), always);
	window.addEventListener("blur", () => safely(release), { signal });
	window.addEventListener("pagehide", finish, always);
	document.addEventListener("visibilitychange", follow, always);
	window.matchMedia(STILL).addEventListener("change", finish, always);
	return stop;
}
