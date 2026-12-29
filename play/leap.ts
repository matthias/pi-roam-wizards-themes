// The way of a whale that was pulled back like a stone in a slingshot. What is shown before and what is flown are the same.

export type Spot = { readonly x: number; readonly y: number };
export type Leap = {
	readonly from: Spot;
	readonly to: Spot;
	/** Pixels it rises above the straight line, and seconds it takes. */
	readonly high: number;
	readonly lasts: number;
};

/** Pixels it can be pulled, how many times as far it leaps, and what is no pull yet. */
const FURTHEST = 260;
const TIMES = 4.4;
const LEAST = 14;
const EDGE = 10;
const FLATTEST = 12;
/** Pixels a second, a second. */
const FALL = 2400;

/** Where it goes when it is let go at `at`: to the other side, further with a longer pull, and never out of the window. */
export function leapFrom(from: Spot, at: Spot, width: number, height: number): Leap | undefined {
	const [dx, dy] = [from.x - at.x, from.y - at.y];
	const pull = Math.hypot(dx, dy);
	if (pull < LEAST) return undefined;
	const far = (Math.min(FURTHEST, pull) * TIMES) / pull;
	const inside = (value: number, size: number) => Math.min(size - EDGE, Math.max(EDGE, value));
	const to = { x: inside(from.x + dx * far, width), y: inside(from.y + dy * far, height) };
	const lasting = (high: number): Leap => ({ from, to, high, lasts: Math.sqrt((8 * high) / FALL) });
	let leap = lasting(34 + Math.hypot(to.x - from.x, to.y - from.y) * 0.24);
	// Flatter where it would leave the window above.
	while (leap.high > FLATTEST && highestOf(leap) < EDGE) leap = lasting(leap.high * 0.9);
	// But not faster than one can follow.
	return { ...leap, lasts: Math.max(leap.lasts, 0.45) };
}

/** Where it is at a share of the way, 0 to 1. */
export const along = ({ from, to, high }: Leap, share: number): Spot => ({
	x: from.x + (to.x - from.x) * share,
	y: from.y + (to.y - from.y) * share - 4 * high * share * (1 - share),
});

const highestOf = (leap: Leap) => Math.min(...[0.5, 0.6, 0.7, 0.8, 0.9].map((share) => along(leap, share).y));

/** Where it heads there: how far it moves in a second. */
export const headingOf = ({ from, to, high, lasts }: Leap, share: number): Spot => ({
	x: (to.x - from.x) / lasts,
	y: (to.y - from.y - 4 * high * (1 - 2 * share)) / lasts,
});
