// Many small figures at once, as the options in the settings are. Each takes some milliseconds, so they are drawn one
// after the other, and the page answers in between.

import { useEffect, useMemo, useRef } from "react";
import { buildFigure } from "./figure.ts";
import { DENSITY, paint } from "./figure-view.tsx";
import { stackSize, type View } from "./stack.ts";
import { type Avatar, FIRST } from "./traits.ts";

const waiting = new Set<() => void>();

function drawNext(): void {
	const [next] = waiting;
	if (next === undefined) return;
	next();
	waiting.delete(next);
	if (waiting.size > 0) window.setTimeout(drawNext);
}

/** A figure that stands still, one pixel for each of its cubes. */
export function StillFigure({ avatar, view }: { readonly avatar: Avatar; readonly view: View }) {
	const canvas = useRef<HTMLCanvasElement>(null);
	// Every figure is as large as the first one.
	const { width, height } = useMemo(() => stackSize(buildFigure(FIRST), 1, view), [view]);
	const look = JSON.stringify(avatar);
	useEffect(() => {
		const draw = () => {
			if (canvas.current) paint(canvas.current, buildFigure(JSON.parse(look)), { view, scale: DENSITY });
		};
		// Not before a person scrolls there: most open the settings for something else.
		const seen = new IntersectionObserver((entries) => {
			if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
			seen.disconnect();
			if (waiting.size === 0) window.setTimeout(drawNext);
			waiting.add(draw);
		});
		if (canvas.current) seen.observe(canvas.current);
		return () => {
			seen.disconnect();
			waiting.delete(draw);
		};
	}, [look, view]);
	return (
		// biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas takes no focus by itself.
		<canvas
			aria-hidden="true"
			height={height * DENSITY}
			ref={canvas}
			style={{ width, height, imageRendering: "pixelated" }}
			width={width * DENSITY}
		/>
	);
}
