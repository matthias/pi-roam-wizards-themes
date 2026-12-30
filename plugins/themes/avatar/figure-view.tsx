// The avatar on the page: the pixel figure on a canvas, whose head follows the mouse.

import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { buildFigure } from "./figure.ts";
import { type Look, lookAt, lookStep, STRAIGHT, sameLook } from "./look.ts";
import type { Model } from "./model.ts";
import { headPoint, renderStack, type StackOptions, stackSize, type View } from "./stack.ts";
import type { Avatar } from "./traits.ts";

/** The angle it stands at: turned a little, so the face and one side show. */
const STILL = -0.5;
const ROUND = Math.PI * 2;
/** By itself a figure that turns goes round once in 24 seconds, in small steps. */
const IDLE_STEP = ROUND / 120;
const IDLE_MS = 200;
const KEY_STEP = ROUND / 24;
/** Pixels from the head at which it is turned most of the way towards the mouse. */
const REACH = 160;
/** How much of the way the head goes in one frame. */
const EASE = 0.2;

/** The screen's pixels for each of the page's: a whole number, so all cubes are the same size. */
export const DENSITY = Math.min(2, Math.max(1, Math.round(window.devicePixelRatio)));

export function paint(
	canvas: HTMLCanvasElement,
	model: Model,
	{ angle = STILL, ...options }: Omit<StackOptions, "angle"> & { readonly angle?: number },
): void {
	const { width, height, data } = renderStack(model, { angle, ...options });
	const image = new ImageData(width, height);
	image.data.set(data);
	canvas.getContext("2d")?.putImageData(image, 0, 0);
}

const isCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Props = {
	readonly avatar: Avatar;
	/** Pixels of the page for each cube of the figure, a whole number. */
	readonly size: number;
	/** `head`: head and shoulders in a square of 40 cubes. */
	readonly view: View;
	readonly className?: string | undefined;
	/** Its head follows the mouse. */
	readonly follows?: boolean;
	/** With a name it turns: by itself, and by a drag or the arrow keys. */
	readonly turns?: string;
};

export function Figure({ avatar, size, view, className, follows = false, turns }: Props) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const [angle, setAngle] = useState(STILL);
	/** The person has turned it: it no longer turns by itself. */
	const [isHeld, setHeld] = useState(false);
	const drag = useRef<{ readonly x: number; readonly angle: number }>(undefined);
	const model = useMemo(() => buildFigure(avatar), [avatar]);
	const scale = size * DENSITY;
	const picture = stackSize(model, scale, view);
	const width = Math.ceil(picture.width / DENSITY);
	const height = Math.ceil(picture.height / DENSITY);
	const { turn, tilt } = useLook(canvas, follows, angle, headPoint(model, size, view));
	useEffect(() => {
		if (canvas.current) paint(canvas.current, model, { angle, scale, view, look: { turn, tilt } });
	}, [model, angle, scale, view, turn, tilt]);
	const isTurning = turns !== undefined && !isHeld;
	useEffect(() => {
		if (!isTurning || isCalm()) return;
		const timer = window.setInterval(() => setAngle((now) => now + IDLE_STEP), IDLE_MS);
		return () => window.clearInterval(timer);
	}, [isTurning]);
	const shape = {
		className,
		height: height * DENSITY,
		ref: canvas,
		style: { width, height, imageRendering: "pixelated" },
		width: width * DENSITY,
	} as const;
	// biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas takes no focus by itself.
	if (turns === undefined) return <canvas aria-hidden="true" {...shape} />;
	const turnTo = (next: number) => {
		setHeld(true);
		setAngle(next);
	};
	const degrees = Math.round((((angle % ROUND) + ROUND) % ROUND) * (360 / ROUND)) % 360;
	return (
		<canvas
			{...shape}
			aria-label={turns}
			aria-valuemax={359}
			aria-valuemin={0}
			aria-valuenow={degrees}
			onKeyDown={(event) => {
				const by = event.key === "ArrowLeft" ? 1 : event.key === "ArrowRight" ? -1 : 0;
				if (by === 0 && event.key !== "Home") return;
				event.preventDefault();
				turnTo(by === 0 ? 0 : angle + by * KEY_STEP);
			}}
			onPointerCancel={() => {
				drag.current = undefined;
			}}
			onPointerDown={(event) => {
				event.currentTarget.setPointerCapture(event.pointerId);
				drag.current = { x: event.clientX, angle };
				setHeld(true);
			}}
			onPointerMove={({ clientX }) => {
				const from = drag.current;
				// Once across the figure is half a turn.
				if (from) setAngle(from.angle - ((clientX - from.x) / width) * Math.PI);
			}}
			onPointerUp={() => {
				drag.current = undefined;
			}}
			role="slider"
			tabIndex={0}
		/>
	);
}

/** Where the head looks: towards the mouse, and straight ahead again once it has left the window. */
function useLook(
	canvas: RefObject<HTMLCanvasElement | null>,
	follows: boolean,
	body: number,
	head: { readonly x: number; readonly y: number },
): Look {
	const [look, setLook] = useState<Look>(STRAIGHT);
	const now = useRef({ body, head });
	useEffect(() => {
		now.current = { body, head };
	});
	useEffect(() => {
		if (!follows || isCalm()) return;
		let mouse: { readonly x: number; readonly y: number } | undefined;
		let at = STRAIGHT;
		let drawn = STRAIGHT;
		let frame: number | undefined;
		const step = () => {
			frame = undefined;
			const place = canvas.current?.getBoundingClientRect();
			if (place === undefined) return;
			const { body, head } = now.current;
			const to = mouse ? lookAt(mouse.x - place.x - head.x, mouse.y - place.y - head.y, REACH, body) : STRAIGHT;
			const turn = at.turn + (to.turn - at.turn) * EASE;
			const tilt = at.tilt + (to.tilt - at.tilt) * EASE;
			const isThere = Math.abs(to.turn - turn) < 0.005 && Math.abs(to.tilt - tilt) < 0.02;
			at = isThere ? to : { turn, tilt };
			if (!sameLook(at, drawn)) {
				drawn = lookStep(at);
				setLook(drawn);
			}
			if (!isThere) frame = requestAnimationFrame(step);
		};
		const look = (to: typeof mouse) => {
			mouse = to;
			frame ??= requestAnimationFrame(step);
		};
		const moved = ({ pointerType, clientX: x, clientY: y }: PointerEvent) => {
			if (pointerType === "mouse") look({ x, y });
		};
		const left = () => look(undefined);
		window.addEventListener("pointermove", moved, { passive: true });
		document.documentElement.addEventListener("pointerleave", left);
		return () => {
			window.removeEventListener("pointermove", moved);
			document.documentElement.removeEventListener("pointerleave", left);
			if (frame !== undefined) cancelAnimationFrame(frame);
		};
	}, [canvas, follows]);
	return look;
}
