// A moving background on the page: behind all of it, or as a picture in the settings.

import { createPortal } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useRef } from "react";
import type { BackgroundSettings } from "./backgrounds.ts";
import { NO_CHOICE, spotFor, timeFor } from "./city/spot.ts";
import type { Palette } from "./glass.ts";
import { eased, type Moment, type Scene } from "./scenes/kit.ts";
import { drawnWhole, isBusy } from "./scenes/raster.ts";
import { SCENES, timeOf } from "./scenes.ts";

/** Pixels a scene is drawn in at most: a larger window shows them larger. */
const MOST_PIXELS = 1_800_000;
/** How often a still picture of a place follows the clock, in milliseconds. */
const CLOCK = 60_000;
/** Milliseconds a finished scene takes to come out of its plain colors, and how often a second it is drawn meanwhile. */
const FADE = 700;
const FADE_RATE = 30;
/** The share of its pace on battery. */
const SAVING = 0.6;
/** How often it looks whether someone is back at the window, in milliseconds. */
const LOOK = 1000;
const STILL = "(prefers-reduced-motion: reduce)";

/** Not in every browser. */
type Battery = EventTarget & { readonly charging: boolean };
let battery: Battery | undefined;
if (typeof navigator !== "undefined" && "getBattery" in navigator)
	void (navigator.getBattery as () => Promise<Battery>)().then(
		(found) => {
			battery = found;
		},
		() => undefined,
	);

export type Shown = { readonly settings: BackgroundSettings; readonly palette: Palette };

/** Behind the page: below everything in it, and in nobody's way. */
export function PageScene({ isPlayed, ...shown }: Shown & { readonly isPlayed: boolean }) {
	// Other plugins ask for `canvas[data-wizards-scene]` to know that there is a background: the name stays.
	return createPortal(
		<SceneCanvas
			{...shown}
			data-wizards-scene={shown.settings.scene}
			isMoving
			isPlayed={isPlayed}
			style={{
				position: "fixed",
				inset: 0,
				zIndex: -1,
				inlineSize: "100%",
				blockSize: "100%",
				pointerEvents: "none",
			}}
		/>,
		document.body,
	);
}

/** `across`: how wide the scene is taken to be in a small picture, so its parts are small too. */
export function SceneCanvas({
	settings,
	palette,
	isMoving,
	across,
	isPlayed = false,
	...rest
}: Shown & {
	readonly isMoving: boolean;
	readonly across?: number;
	readonly isPlayed?: boolean;
} & React.ComponentProps<"canvas">) {
	const canvas = useRef<HTMLCanvasElement>(null);
	/** Seconds it has moved: goes on through a change of its settings. */
	const moved = useRef(0);
	/** Since when it is finished. Another scene or other colors start with plain colors again. */
	const begun = useRef<{ readonly key: string; isAsked: boolean; since?: number }>({ key: "", isAsked: false });
	/** Draws once more. A part that takes long is asked for once and may be finished after a change: then this is the new one. */
	const again = useRef<() => void>(undefined);
	useEffect(() => {
		const at = canvas.current;
		const pen = at?.getContext("2d", { alpha: false });
		if (!at || !pen) return;
		const scene: Scene = SCENES[settings.scene];
		const rate = (isPlayed && scene.played) || scene.rate;
		const isStill = window.matchMedia(STILL);
		const place = settings.city ?? NO_CHOICE;
		const spot = settings.scene === "city" ? spotFor(place) : undefined;
		let asked: number | undefined;
		/** A part is finished: a picture that stands still has to be drawn once more. */
		const askAgain = () => {
			asked ??= requestAnimationFrame(() => {
				asked = undefined;
				if (timer === undefined && frame === undefined) draw();
			});
		};
		again.current = askAgain;
		const { ground, inks, shine, warm, deep } = palette;
		const key = [settings.scene, ground, ...inks, shine, warm, deep].join();
		if (begun.current.key !== key) begun.current = { key, isAsked: false };
		const start = begun.current;
		/** 0: only its plain colors, 1: all of it. */
		let seen = start.since === undefined ? 0 : 1;
		let timer: number | undefined;
		let frame: number | undefined;
		let isWhole = false;
		let drawn = 0;
		const draw = () => {
			const { clientWidth, clientHeight } = at;
			if (clientWidth === 0 || clientHeight === 0) return;
			const width = across ?? clientWidth;
			const height = (width / clientWidth) * clientHeight;
			const sharp = across === undefined ? scene.detail : (clientWidth / across) * window.devicePixelRatio;
			const scale = Math.min(sharp, Math.sqrt(MOST_PIXELS / (width * height)));
			const [pixelsAcross, pixelsDown] = [Math.ceil(width * scale), Math.ceil(height * scale)];
			if (at.width !== pixelsAcross || at.height !== pixelsDown) {
				at.width = pixelsAcross;
				at.height = pixelsDown;
			}
			pen.setTransform(pixelsAcross / width, 0, 0, pixelsDown / height, 0, 0);
			const time = timeOf(settings.scene, isStill.matches ? 0 : moved.current, settings.speed);
			const moment: Moment = {
				width,
				height,
				time,
				density: settings.density / 100,
				seed: settings.seed,
				palette,
				isPlayed,
				again: () => again.current?.(),
				...(spot && { spot, now: timeFor(place, spot, Date.now()) }),
			};
			// The plain colors are there at once; what takes longer comes after them.
			// Until it is seen for the first time, it isn't drawn while parts are missing.
			const isComing = start.since === undefined && isBusy(at);
			isWhole = start.isAsked && !isComing && drawnWhole(at, () => scene.draw(pen, moment));
			const now = performance.now();
			drawn = now;
			if (isWhole) start.since ??= now;
			const isSudden = !isMoving || isStill.matches;
			seen = start.since === undefined ? 0 : isSudden ? 1 : Math.min(1, (now - start.since) / FADE);
			if (seen < 1) {
				const colors = scene.plain?.(moment) ?? [ground, ground];
				const plain = pen.createLinearGradient(0, 0, 0, height);
				for (const [n, color] of colors.entries()) plain.addColorStop(n / (colors.length - 1), color);
				pen.globalAlpha = 1 - eased(seen);
				pen.fillStyle = plain;
				pen.fillRect(0, 0, width, height);
				pen.globalAlpha = 1;
			}
			// Also at the very start of the fade: nothing else draws a scene that stands still.
			if (!start.isAsked || (start.since !== undefined && seen < 1)) askAgain();
			start.isAsked = true;
		};
		let last: number | undefined;
		let clock: number | undefined;
		const stop = () => {
			window.clearTimeout(timer);
			window.clearInterval(clock);
			if (frame !== undefined) cancelAnimationFrame(frame);
			timer = frame = last = undefined;
		};
		/** Another window is in front: it waits as it is, once it is finished. */
		const isAway = () => !isPlayed && isWhole && seen === 1 && !document.hasFocus();
		const next = () => {
			timer = undefined;
			frame = requestAnimationFrame((now) => {
				if (isAway()) {
					last = undefined;
					if (spot && now - drawn > CLOCK) draw();
					timer = window.setTimeout(next, LOOK);
					return;
				}
				moved.current += last === undefined ? 0 : (now - last) / 1000;
				last = now;
				draw();
				const pace = battery?.charging === false && !isPlayed ? rate * SAVING : rate;
				timer = window.setTimeout(next, 1000 / (seen > 0 && seen < 1 ? FADE_RATE : pace) - 8);
			});
		};
		/** Moves only where someone sees it and wants it to. */
		const follow = () => {
			stop();
			draw();
			if (!isMoving || document.hidden) return;
			if ((settings.speed > 0 || isPlayed) && !isStill.matches) next();
			else if (spot) clock = window.setInterval(draw, CLOCK);
		};
		follow();
		const size = new ResizeObserver(draw);
		size.observe(at);
		isStill.addEventListener("change", follow);
		document.addEventListener("visibilitychange", follow);
		return () => {
			stop();
			again.current = undefined;
			if (asked !== undefined) cancelAnimationFrame(asked);
			size.disconnect();
			isStill.removeEventListener("change", follow);
			document.removeEventListener("visibilitychange", follow);
		};
	}, [settings, palette, isMoving, across, isPlayed]);
	return <canvas {...rest} ref={canvas} />;
}
