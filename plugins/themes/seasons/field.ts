// Puts a season on every message field of the page. It lies between the field and what is in it: the text and the
// buttons stay in front of it, and every click goes through.

import { isSaving } from "../battery.ts";
import { FADE_CSS } from "../sheet.ts";
import { flowers } from "./flowers.ts";
import type { Field, Pointer, Show } from "./kit.ts";
import { leaves } from "./leaves.ts";
import type { Dress } from "./match.ts";
import { newYear } from "./newyear.ts";
import { snow } from "./snow.ts";
import { water } from "./water.ts";

const SHOWS: Readonly<Record<Dress, (field: Field) => Show>> = { snow, flowers, water, leaves, newyear: newYear };

/** Pi Roam's name for the frame around the text and its buttons (its `transcript` plugin's `contract.web.ts`). */
const FIELD = "[data-composer-field]";
/** Room for it around the field: over it, beside it and below. */
const OVER = 134;
const BESIDE = 24;
const BELOW = 46;
/** How often a second it is drawn, and on battery. */
const RATE = 30;
const SAVING_RATE = 18;
/** Longer than this between two moments, in seconds, and it goes on from where it was. */
const MOST = 0.1;
/** How often it looks whether someone is back at the window, and how soon it finds a new field, in milliseconds. */
const LOOK = 1000;
const FIND = 120;

type Dressed = {
	readonly canvas: HTMLCanvasElement;
	layout(): void;
	frame(seconds: number, mouse: Mouse | undefined): void;
	undress(): void;
};
type Mouse = { readonly x: number; readonly y: number; readonly across: number; readonly down: number };

/** Until what it gives back is called. */
export function dressFields(season: Dress): () => void {
	const dressed = new Map<HTMLElement, Dressed>();
	// Pi Roam lays a strip in the page's color over the edge of the field, where the season is: the messages fade out
	// themselves instead, as over a background.
	const sheet = new CSSStyleSheet();
	sheet.replaceSync(FADE_CSS);
	document.adoptedStyleSheets.push(sheet);
	const isStill = window.matchMedia("(prefers-reduced-motion: reduce)");
	let mouse: { x: number; y: number } | undefined;
	let before: { x: number; y: number } | undefined;
	let timer: number | undefined;
	let frame: number | undefined;
	let finding: number | undefined;
	let last: number | undefined;

	const next = () => {
		timer = undefined;
		frame = requestAnimationFrame((now) => {
			frame = undefined;
			if (!document.hasFocus()) {
				last = undefined;
				timer = window.setTimeout(next, LOOK);
				return;
			}
			const seconds = last === undefined ? 0 : Math.min(MOST, (now - last) / 1000);
			last = now;
			const moved = mouse && {
				...mouse,
				across: before && seconds > 0 ? (mouse.x - before.x) / seconds : 0,
				down: before && seconds > 0 ? (mouse.y - before.y) / seconds : 0,
			};
			before = mouse;
			for (const one of dressed.values()) one.frame(seconds, moved);
			timer = window.setTimeout(next, 1000 / (isSaving() ? SAVING_RATE : RATE) - 8);
		});
	};
	const stop = () => {
		window.clearTimeout(timer);
		if (frame !== undefined) cancelAnimationFrame(frame);
		timer = frame = last = undefined;
	};
	const follow = () => {
		stop();
		if (dressed.size > 0 && !document.hidden && !isStill.matches) next();
	};
	const find = () => {
		finding = undefined;
		const had = dressed.size;
		for (const [field, one] of dressed)
			if (!field.isConnected || !one.canvas.isConnected) {
				one.undress();
				dressed.delete(field);
			}
		for (const field of document.querySelectorAll<HTMLElement>(FIELD))
			if (!dressed.has(field)) dressed.set(field, dress(field, season));
		if (had === 0 || dressed.size === 0) follow();
	};
	const move = ({ clientX, clientY, pointerType }: PointerEvent) => {
		mouse = pointerType === "touch" ? undefined : { x: clientX, y: clientY };
	};
	const leave = () => {
		mouse = undefined;
	};
	find();
	const watch = new MutationObserver(() => {
		finding ??= window.setTimeout(find, FIND);
	});
	watch.observe(document.body, { childList: true, subtree: true });
	window.addEventListener("pointermove", move, { passive: true });
	document.documentElement.addEventListener("pointerleave", leave);
	document.addEventListener("visibilitychange", follow);
	isStill.addEventListener("change", follow);
	return () => {
		stop();
		window.clearTimeout(finding);
		watch.disconnect();
		window.removeEventListener("pointermove", move);
		document.documentElement.removeEventListener("pointerleave", leave);
		document.removeEventListener("visibilitychange", follow);
		isStill.removeEventListener("change", follow);
		for (const one of dressed.values()) one.undress();
		document.adoptedStyleSheets = document.adoptedStyleSheets.filter((one) => one !== sheet);
	};
}

function dress(at: HTMLElement, season: Dress): Dressed {
	const canvas = document.createElement("canvas");
	canvas.setAttribute("aria-hidden", "true");
	canvas.dataset.wizardsSeason = season;
	Object.assign(canvas.style, { position: "absolute", zIndex: "-1", pointerEvents: "none", maxInlineSize: "none" });
	const pen = canvas.getContext("2d")!;
	const { isolation } = at.style;
	// Its own layer, so that what is behind the text is still in front of the field's color.
	at.style.isolation = "isolate";
	at.append(canvas);
	canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: "ease-out" });
	const isDark = isLight(pen, getComputedStyle(at).color);
	let field: Field | undefined;
	let show: Show | undefined;
	let beside = BESIDE;
	let scale = 1;
	const draw = () => {
		if (!field || !show) return;
		pen.setTransform(1, 0, 0, 1, 0, 0);
		pen.clearRect(0, 0, canvas.width, canvas.height);
		pen.setTransform(scale, 0, 0, scale, beside * scale, OVER * scale);
		show.draw(pen, field, scale);
	};
	const layout = () => {
		const { offsetWidth: width, offsetHeight: height } = at;
		if (width === 0 || height === 0) return;
		const { left, right } = at.getBoundingClientRect();
		const style = getComputedStyle(at);
		const radius = Math.min(Number.parseFloat(style.borderTopLeftRadius) || 0, height / 2);
		// Never beyond the window, where it would make the page wider.
		beside = Math.max(0, Math.min(BESIDE, Math.floor(left), Math.floor(window.innerWidth - right)));
		scale = Math.min(2, window.devicePixelRatio || 1);
		const isNew = field?.width !== width || field.radius !== radius;
		field = { width, height, radius, isDark };
		if (isNew) show = SHOWS[season](field);
		const [across, down] = [width + beside * 2, height + OVER + BELOW];
		canvas.width = Math.ceil(across * scale);
		canvas.height = Math.ceil(down * scale);
		// From the inner side of its frame, which is where an absolute place counts from.
		Object.assign(canvas.style, {
			left: `${-beside - at.clientLeft}px`,
			top: `${-OVER - at.clientTop}px`,
			inlineSize: `${across}px`,
			blockSize: `${down}px`,
		});
		draw();
	};
	const size = new ResizeObserver(layout);
	size.observe(at);
	return {
		canvas,
		layout,
		frame(seconds, mouse) {
			if (!field || !show || at.offsetWidth === 0) return;
			let pointer: Pointer | undefined;
			if (mouse) {
				const { x, y } = at.getBoundingClientRect();
				pointer = { ...mouse, x: mouse.x - x, y: mouse.y - y };
			}
			show.step(seconds, field, pointer);
			draw();
		},
		undress() {
			size.disconnect();
			canvas.remove();
			at.style.isolation = isolation;
		},
	};
}

/** Whether a color of the page is a light one, however it is written. */
function isLight(pen: CanvasRenderingContext2D, color: string): boolean {
	pen.fillStyle = color;
	pen.fillRect(0, 0, 1, 1);
	const [red, green, blue] = pen.getImageData(0, 0, 1, 1).data;
	pen.clearRect(0, 0, 1, 1);
	return red! * 0.3 + green! * 0.59 + blue! * 0.11 > 128;
}
