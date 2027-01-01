// One rocket and what it bursts into. Where each spark is follows from how old the burst is, so any moment of it can be
// drawn: in the background, on the message field and in the game.

import { alpha } from "../../kit/tokens.ts";
import { disc, eased, glow, type Pen, random, TURN } from "./kit.ts";

export const KINDS = ["ball", "willow", "ring", "palm", "crackle", "heart"] as const;
export type Kind = (typeof KINDS)[number] | "sign";

export type Burst = {
	readonly x: number;
	readonly y: number;
	/** How far its sparks get. */
	readonly size: number;
	readonly kind: Kind;
	readonly color: string;
	/** Of the sparks inside, and of what is left at the end. */
	readonly other: string;
	readonly seed: number;
	/** Of a sign: where its sparks stop, x, y, x, y… from -1 to 1. */
	readonly sign?: readonly number[];
};

type Way = { readonly lasts: number; readonly sparks: number; readonly falls: number; readonly trail: number };
/** Seconds, how many sparks, how far they fall in a second, and how many seconds long their trails are. */
const WAYS: Readonly<Record<Kind, Way>> = {
	ball: { lasts: 2.6, sparks: 150, falls: 0.1, trail: 0.34 },
	willow: { lasts: 4.2, sparks: 80, falls: 0.2, trail: 0.8 },
	ring: { lasts: 2.4, sparks: 108, falls: 0.09, trail: 0.22 },
	palm: { lasts: 3.2, sparks: 15, falls: 0.17, trail: 0.55 },
	crackle: { lasts: 3, sparks: 150, falls: 0.07, trail: 0.07 },
	heart: { lasts: 2.8, sparks: 64, falls: 0.06, trail: 0.2 },
	sign: { lasts: 3.6, sparks: 0, falls: 0.03, trail: 0.08 },
};
export const lastsOf = (kind: Kind): number => WAYS[kind].lasts;

/** How bright it lights up what is around it, 0 to 1. */
export const flashOf = ({ kind }: Burst, age: number): number =>
	age < 0 || age > WAYS[kind].lasts ? 0 : eased(age, 0, 0.06) * (1 - eased(age, 0.05, WAYS[kind].lasts * 0.75));

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
/** Where a spark heads, as far as 1. */
function headingOf({ kind, seed, sign }: Burst, n: number, all: number): readonly [number, number] {
	const jitter = 0.94 + 0.12 * random(seed, n, 1);
	const start = random(seed, 1, 2) * TURN;
	if (kind === "sign") return [sign![n * 2]!, sign![n * 2 + 1]!];
	if (kind === "heart") {
		const at = (n / all) * TURN;
		const y = 13 * Math.cos(at) - 5 * Math.cos(2 * at) - 2 * Math.cos(3 * at) - Math.cos(4 * at);
		return [(16 * Math.sin(at) ** 3) / 17, -y / 17];
	}
	if (kind === "ring" && n % 3 > 0) {
		// Seen from aside, and turned.
		const at = (n / all) * TURN;
		const [x, y] = [Math.cos(at) * jitter, Math.sin(at) * jitter * 0.42];
		const [cos, sin] = [Math.cos(start), Math.sin(start)];
		return [x * cos - y * sin, x * sin + y * cos];
	}
	if (kind === "palm") {
		const at = -Math.PI / 2 + ((n + 0.5) / all - 0.5) * 4.4;
		return [Math.cos(at) * jitter, Math.sin(at) * jitter];
	}
	// Evenly over a ball that is seen from the front.
	const high = 1 - (2 * (n + 0.5)) / all;
	const around = Math.sqrt(1 - high * high);
	const inner = kind === "ring" ? 0.42 : 1;
	return [Math.cos(n * GOLDEN + start) * around * jitter * inner, high * jitter * inner];
}

/** The air lets nothing fall faster and faster. */
const fallen = (age: number) => (age * age) / (1 + age * 0.45);

const LEVELS = 4;
/** `age` in seconds since it burst. `line`: how wide the sparks are. */
export function drawBurst(pen: Pen, burst: Burst, age: number, line = 1.6): void {
	const { x, y, size, kind, color, other, seed, sign } = burst;
	const { lasts, falls, trail, ...way } = WAYS[kind];
	if (age < 0 || age >= lasts) return;
	const sparks = sign ? sign.length / 2 : way.sparks;
	const reachAt = (at: number) => 1 - Math.exp(-(kind === "willow" || kind === "palm" ? 2.2 : 3.4) * at);
	if (age < 0.5) glow(pen, x, y, size * (0.3 + age * 1.6), color, 0.55 * (1 - age / 0.5));
	/** The ends of the trails, by color and brightness: a few long lines take far less than many short ones. */
	const lines: number[][] = Array.from({ length: LEVELS * 2 }, () => []);

	for (let n = 0; n < sparks; n++) {
		const own = random(seed, n, 3);
		const left = 1 - eased(age / lasts, 0.42 + own * 0.3, 0.72 + own * 0.28);
		if (left <= 0.02) continue;
		// At the end they flicker.
		const isFlicking = kind === "crackle" ? age > 0.5 : age > lasts * 0.5;
		if (isFlicking && random(seed + Math.floor(age * 13 + own * 9), n, 4) > (kind === "crackle" ? 0.45 : 0.78))
			continue;
		const [across, down] = headingOf(burst, n, sparks);
		const isOther = kind === "ring" ? n % 3 === 0 : kind === "ball" ? n % 5 === 0 : age > lasts * (0.4 + own * 0.3);
		const level = Math.min(LEVELS - 1, Math.floor(left * LEVELS));
		const before = Math.max(0, age - trail * (0.6 + own * 0.8));
		const heavy = falls * size * (0.8 + own * 0.4);
		const [to, from] = [reachAt(age) * size, reachAt(before) * size];
		lines[level + (isOther ? LEVELS : 0)]!.push(
			x + across * from,
			y + down * from + heavy * fallen(before),
			x + across * to,
			y + down * to + heavy * fallen(age),
		);
	}
	pen.lineCap = "round";
	for (let at = 0; at < lines.length; at++) {
		const all = lines[at]!;
		if (all.length === 0) continue;
		const share = ((at % LEVELS) + 1) / LEVELS;
		const paint = at < LEVELS ? color : other;
		/** The front `part` of each trail. */
		const along = (part: number) => {
			pen.beginPath();
			for (let n = 0; n < all.length; n += 4) {
				const [fromX, fromY, x, y] = [all[n]!, all[n + 1]!, all[n + 2]!, all[n + 3]!];
				pen.moveTo(x + (fromX - x) * part, y + (fromY - y) * part);
				pen.lineTo(x, y + 0.01);
			}
			pen.stroke();
		};
		// Faint and long, wide and faint at the front, and a bright end: they shine and leave a trail.
		pen.strokeStyle = alpha(paint, share * 0.5);
		pen.lineWidth = line * 0.7;
		along(1);
		pen.strokeStyle = alpha(paint, share * 0.24);
		pen.lineWidth = line * 3.6;
		along(0.3);
		pen.strokeStyle = alpha(paint, share);
		pen.lineWidth = line * 1.15;
		along(0.22);
	}
}

/** Where a rocket is at a share of its way: fast at first, and slower towards the top. */
export function upTo(
	fromX: number,
	fromY: number,
	x: number,
	y: number,
	share: number,
	seed = 0,
): readonly [number, number] {
	const up = 1 - (1 - share) ** 2;
	return [fromX + (x - fromX) * share + Math.sin(share * 21 + seed) * 1.6 * share, fromY + (y - fromY) * up];
}

/** On its way up, with sparks that fall behind it. `share` of the way, 0 to 1. */
export function drawRocket(
	pen: Pen,
	{ x: fromX, y: fromY }: { readonly x: number; readonly y: number },
	{ x, y, seed }: { readonly x: number; readonly y: number; readonly seed: number },
	share: number,
	color: string,
	head = 1.8,
): void {
	if (share < 0 || share >= 1) return;
	const at = (part: number) => upTo(fromX, fromY, x, y, part, seed);
	for (let n = 1; n < 20; n++) {
		const part = share - n * 0.011;
		if (part < 0) break;
		const [tailX, tailY] = at(part);
		pen.fillStyle = alpha(color, 0.75 * (1 - n / 20) ** 1.3);
		const loose = random(seed + Math.floor(share * 40), n, 6) - 0.5;
		disc(pen, tailX + loose * n * 0.34, tailY + n * 0.5, head * (0.85 - n * 0.026));
	}
	const [headX, headY] = at(share);
	glow(pen, headX, headY, head * 7, color, 0.6);
	pen.fillStyle = color;
	disc(pen, headX, headY, head);
}

/** The burning end of a sparkler. */
export function sparkler(
	pen: Pen,
	x: number,
	y: number,
	size: number,
	seed: number,
	time: number,
	color: string,
): void {
	glow(pen, x, y, size * 2, color, 0.55);
	const now = Math.floor(time * 14);
	pen.strokeStyle = color;
	pen.lineWidth = Math.max(0.7, size / 14);
	pen.beginPath();
	for (let n = 0; n < 16; n++) {
		const way = random(seed + now, n, 81) * TURN;
		const far = size * (0.35 + random(seed + now, n, 82) * 0.75);
		const near = far * random(seed + now, n, 83) * 0.7;
		pen.moveTo(x + Math.cos(way) * near, y + Math.sin(way) * near);
		pen.lineTo(x + Math.cos(way) * far, y + Math.sin(way) * far);
	}
	pen.stroke();
	pen.fillStyle = color;
	disc(pen, x, y, size * 0.13);
}
