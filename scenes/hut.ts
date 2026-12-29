// A hut of logs in the snow, worked out pixel by pixel as the mountains are: every pixel looks for what it meets, and
// from there for the sun or the moon. One unit is the hut's length; x runs along the ridge, y across, z up.

import { blend, eased, glow, type Moment, type Pen, random, shape } from "./kit.ts";
import { type Color, colorOf, type Mix, noiseOf, raster, type Work } from "./raster.ts";

type Point = readonly [x: number, y: number, z: number];
/** Where its middle stands on the ground, and how many pixels a unit is. */
export type Site = { readonly x: number; readonly y: number; readonly size: number };

/** Half its length and width, how high the walls are, and how far the roof stands out. */
const [LONG, WIDE, WALL, OUT] = [0.5, 0.4, 0.49, 0.11];
const PITCH = 0.56;
const [COS, SIN] = [Math.cos(PITCH), Math.sin(PITCH)];
const RIDGE = WALL + WIDE * Math.tan(PITCH);
const EAVE = (WIDE + OUT) / COS;
const STONE = 0.1;

/** Seen from the front right, a little from above. */
const [TURNED, RAISED] = [0.72, 0.27];
const [ACROSS, ASIDE] = [Math.cos(TURNED), Math.sin(TURNED)];
const [LEVEL, DOWN] = [Math.cos(RAISED), Math.sin(RAISED)];
const LOOK: Point = [-ASIDE * LEVEL, ACROSS * LEVEL, -DOWN];
const UP: Point = [-ASIDE * DOWN, ACROSS * DOWN, LEVEL];
/** The light comes from the left, and low. */
const LIGHT: Point = (() => {
	const [x, y, z] = [-1.35 * ACROSS - 0.4 * ASIDE, -1.35 * ASIDE + 0.4 * ACROSS, 0.72];
	const far = Math.hypot(x, y, z);
	return [x / far, y / far, z / far];
})();

/** On a wall: the middle, half as wide, half as high. The front has the door, the gable is in the shade. */
type Opening = { readonly at: number; readonly up: number; readonly wide: number; readonly high: number };
const FRONT: readonly Opening[] = [
	{ at: -0.33, up: 0.31, wide: 0.062, high: 0.068 },
	{ at: -0.04, up: 0.31, wide: 0.062, high: 0.068 },
];
const GABLE: readonly Opening[] = [
	{ at: -0.19, up: 0.31, wide: 0.06, high: 0.068 },
	{ at: 0.17, up: 0.31, wide: 0.06, high: 0.068 },
	{ at: 0, up: 0.575, wide: 0.05, high: 0.05 },
];
const SHUTTER = 0.05;
const DOOR = { at: 0.3, wide: 0.075, top: 0.4 };
const LAMP = { at: 0.18, up: 0.375 };

/** What lights the snow in front of each. */
const FRONT_LIGHTS = [...FRONT, { at: LAMP.at + 0.08, wide: 0.05 }];
const GABLE_LIGHTS = GABLE.slice(0, 2);

const POSTS: readonly (readonly [x: number, y: number])[] = [
	[-0.62, -0.82],
	[-0.95, -0.72],
	[-1.28, -0.6],
	[-1.6, -0.46],
];

const Kind = {
	Ground: 0,
	Wall: 1,
	Boards: 2,
	Snow: 3,
	Chimney: 4,
	Firewood: 5,
	Step: 6,
	Fence: 7,
} as const;
type What = (typeof Kind)[keyof typeof Kind];

/** What is around the hut, and around its fence: from, to. */
type Room = readonly [Point, Point];
const HOUSE: Room = [
	[-0.68, -0.62, 0],
	[0.68, 0.57, RIDGE + 0.24],
];
const FENCE: Room = [
	[-1.7, -0.86, 0],
	[-0.5, -0.35, 0.26],
];
/** From where to where a line is in a room, if it meets it. */
function meets(from: Point, way: Point, [least, most]: Room): [number, number] | undefined {
	let [start, end] = [0, 9];
	for (const n of [0, 1, 2] as const) {
		const [one, other] = [(least[n] - from[n]) / way[n], (most[n] - from[n]) / way[n]];
		start = Math.max(start, Math.min(one, other));
		end = Math.min(end, Math.max(one, other));
	}
	return start < end ? [start, end] : undefined;
}

/** Far quicker than `Math.hypot`. */
const farOf = (x: number, y: number) => Math.sqrt(x * x + y * y);

/** The way out of a box, with round edges. */
const box = (x: number, y: number, z: number, round = 0): number => {
	if (x < 0 && y < 0 && z < 0 && round === 0) return Math.max(x, y, z);
	const [dx, dy, dz] = [x + round, y + round, z + round];
	const [ox, oy, oz] = [Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)];
	return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(dx, dy, dz), 0) - round;
};

/** Where on the screen a point of the hut is. */
export const seen = ({ x, y, size }: Site, [along, over, up]: Point): readonly [x: number, y: number] => [
	x + (along * ACROSS + over * ASIDE) * size,
	y - (along * UP[0] + over * UP[1] + up * UP[2]) * size,
];
export const chimneyTop: Point = [-0.16, -0.12, RIDGE + 0.23];
const lamp: Point = [LAMP.at, -WIDE - 0.03, LAMP.up];

export function* hut(pen: Pen, moment: Moment, site: Site, lit: string, dim: string): Work {
	const { seed, palette } = moment;
	const { shine, inks, warm, deep, isDark } = palette;
	const noise = noiseOf(seed + 9);
	const of = (color: string): Color => colorOf(color);
	const [bright, shade] = [of(lit), of(dim)];
	const [dark, wood, white, sky] = [of(deep), of(warm), of(shine), of(inks[1])];
	const hollow = of(isDark ? blend(dim, deep, 0.5) : blend(dim, inks[1], 0.55));
	const pane = of(isDark ? blend(warm, shine, 0.2) : blend(warm, shine, 0.3));
	const paint = of(isDark ? blend(inks[2], deep, 0.45) : blend(deep, inks[1], 0.25));

	let kind: What = Kind.Ground;
	/** How high the snow lies: blown against the walls, trodden before the door. */
	const ground = (x: number, y: number) => {
		const away = farOf(Math.max(Math.abs(x) - LONG, 0), Math.max(Math.abs(y) - WIDE, 0));
		if (away > 0.7) return 0;
		const heap = 0.085 * Math.exp(-away / 0.11) * (0.8 + noise(x * 3.1, y * 3.1 + 5) * 0.9);
		const path = y < 0 ? eased(Math.abs(x - pathAt(y)), 0.07, 0.16) : 1;
		return heap * path;
	};
	const pathAt = (y: number) => DOOR.at + (y + WIDE) ** 2 * 0.35;
	/** How far it is to the nearest thing at least, and what that is. */
	const near = (x: number, y: number, z: number): number => {
		kind = Kind.Ground;
		let least = (z - ground(x, y)) * 0.8;
		const is = (far: number, what: What) => {
			if (far >= least) return;
			least = far;
			kind = what;
		};
		if (x < -0.55 && y < -0.35) {
			for (const [px, py] of POSTS)
				is(box(Math.abs(x - px) - 0.02, Math.abs(y - py) - 0.02, z - 0.24, 0.008), Kind.Fence);
			const line = -0.82 + (-0.62 - x) * 0.36;
			for (const up of [0.1, 0.18])
				is(box(Math.abs(x + 1.1) - 0.56, Math.abs(y - line) - 0.01, Math.abs(z - up) - 0.015), Kind.Fence);
		}
		if (Math.abs(x) > 0.85 || Math.abs(y) > 0.8) {
			const aside = farOf(Math.max(Math.abs(x) - 0.75, 0), Math.max(Math.abs(y) - 0.7, 0));
			return Math.min(least, aside);
		}
		const [ax, ay] = [Math.abs(x), Math.abs(y)];
		const over = (z - RIDGE) * COS + ay * SIN;
		is(Math.max(ax - LONG, ay - WIDE, over), Kind.Wall);
		is(box(ax - LONG - 0.018, ay - WIDE - 0.018, z - STONE, 0.01), Kind.Wall);
		const down = ay * COS + (RIDGE - z) * SIN;
		is(box(ax - LONG - OUT, down - EAVE, Math.abs(over - 0.018) - 0.018), Kind.Boards);
		if (over > -0.05) {
			// Round at the ridge, and uneven at the edges.
			const soft = Math.sqrt(y * y + 0.004);
			const above = (z - RIDGE) * COS + soft * SIN;
			const along = soft * COS + (RIDGE - z) * SIN;
			const uneven = noise(x * 5, y * 5 + 40) * 0.013;
			is(
				box(
					ax - LONG - OUT - 0.012 - uneven,
					along - EAVE - 0.018 - uneven,
					Math.abs(above - 0.085) - 0.052 - uneven,
					0.048,
				) * 0.85,
				Kind.Snow,
			);
			if (z > RIDGE - 0.1) {
				const [cx, cy] = [Math.abs(x - chimneyTop[0]) - 0.055, Math.abs(y - chimneyTop[1]) - 0.055];
				is(box(cx, cy, z - RIDGE - 0.18), Kind.Chimney);
				is(box(cx - 0.014, cy - 0.014, Math.abs(z - RIDGE - 0.165) - 0.01), Kind.Chimney);
				is(box(cx - 0.012, cy - 0.012, Math.abs(z - RIDGE - 0.2) - 0.026, 0.024), Kind.Snow);
			}
		}
		// Firewood at the gable, a step before the door.
		if (z < 0.4) {
			const pile = Math.abs(x - LONG - 0.06) - 0.055;
			is(box(pile, Math.abs(y - 0.17) - 0.17, z - 0.19, 0.01), Kind.Firewood);
			is(box(pile - 0.008, Math.abs(y - 0.17) - 0.178, Math.abs(z - 0.205) - 0.022, 0.02), Kind.Snow);
			is(box(Math.abs(x - DOOR.at) - 0.11, Math.abs(y + WIDE + 0.05) - 0.06, z - 0.075, 0.008), Kind.Step);
		} else least = Math.min(least, z - 0.25);
		return least;
	};
	/** 0 in the shade, 1 in the light, soft between. */
	const sun = (x: number, y: number, z: number): number => {
		let free = 1;
		for (let way = 0.012, n = 0; n < 26 && way < 2.4; n++) {
			const pz = z + LIGHT[2] * way;
			if (pz > RIDGE + 0.24) break;
			const far = near(x + LIGHT[0] * way, y + LIGHT[1] * way, pz);
			if (far < 0.0015) return 0;
			free = Math.min(free, (far * 16) / way);
			way += Math.max(0.012, far);
		}
		return eased(free);
	};
	/** How much light of the windows and the lamp gets there. */
	const warmth = (x: number, y: number, z: number): number => {
		if (z > 0.8) return 0;
		let sum = 0;
		const front = -WIDE - y;
		const beside = x - LONG;
		if (front > 0)
			for (const { at, wide } of FRONT_LIGHTS)
				sum += Math.exp(-(((x - at) / (wide + front * 0.42)) ** 2) - front / 0.42);
		if (beside > 0)
			for (const { at, wide } of GABLE_LIGHTS)
				sum += Math.exp(-(((y - at) / (wide + beside * 0.42)) ** 2) - beside / 0.42);
		return Math.min(1, sum) * Math.exp(-Math.max(0, z - 0.35) * 5);
	};

	/** A wall at `along` and `z`: stone, logs, boards under the roof, and what is in it. */
	const wall = (isFront: boolean, along: number, z: number, light: number, mix: Mix): void => {
		const holes = isFront ? FRONT : GABLE;
		const of = (share: number, tone = light) => mix.set(dark).to(wood, share * tone);
		const moonlit = (much: number) => isDark && mix.to(sky, much * light);
		if (z < STONE) {
			const row = Math.floor(z / 0.036);
			const at = along / 0.075 + (row % 2) * 0.5;
			const stone = random(seed + row, Math.floor(at) + 40, 141);
			const joint = Math.min(at - Math.floor(at), 1 - (at - Math.floor(at))) < 0.07 || z / 0.036 - row < 0.14;
			mix.set(dark).to(shade, joint ? 0.1 : (0.3 + stone * 0.35) * light);
			return;
		}
		for (const { at, up, wide, high } of holes) {
			const [dx, dz] = [Math.abs(along - at), Math.abs(z - up)];
			if (dx < wide && dz < high) {
				const isFrame = dx > wide - 0.012 || dz > high - 0.012 || dx < 0.005 || Math.abs(z - up - 0.012) < 0.005;
				if (isFrame) mix.set(dark).to(isDark ? wood : white, isDark ? 0.35 : 0.35 + light * 0.4);
				else {
					mix.set(pane);
					// A curtain to both sides, and it is darker under the ceiling.
					mix.to(wood, eased(dx / wide, 0.45, 0.8) * 0.65 + eased((z - up) / high, 0, 1) * 0.35);
					if (!isDark) mix.to(dark, 0.3).to(white, noise(along * 9 + z * 9, 3) > 0.12 ? 0.3 : 0);
				}
				return;
			}
			if (dz < high + 0.014 && dx < wide + 0.006 && z < up) {
				// Snow on the sill.
				mix.set(shade).to(bright, light * 0.9);
				return;
			}
			if (dx < wide + SHUTTER && dz < high && high > 0.06) {
				const slat = ((z + 1) / 0.017) % 1;
				const isEdge = dx > wide + SHUTTER - 0.007 || dx < wide + 0.007 || dz > high - 0.009;
				mix.set(dark).to(paint, isEdge ? 0.95 : 0.5 + slat * 0.3);
				if (isDark) mix.to(sky, 0.15 * light);
				else mix.to(bright, light * (isEdge ? 0.4 : 0.12 + slat * 0.2));
				return;
			}
		}
		if (isFront && Math.abs(along - DOOR.at) < DOOR.wide && z < DOOR.top) {
			const dx = along - DOOR.at;
			if (Math.abs(dx) > DOOR.wide - 0.014 || z > DOOR.top - 0.014) of(0.75);
			else if (z > 0.3 && z < 0.365 && Math.abs(dx) < 0.036) mix.set(pane).to(dark, isDark ? 0.05 : 0.25);
			else if (Math.hypot(dx - 0.042, z - 0.225) < 0.007) mix.set(white);
			else of(((dx + 1) / 0.022) % 1 < 0.13 ? 0.2 : 0.56);
			moonlit(0.12);
			return;
		}
		if (!isFront && z > WALL - 0.01) {
			const board = (along + 1) / 0.042;
			const edge = board % 1;
			of(z < WALL + 0.012 ? 0.65 : edge < 0.12 ? 0.05 : 0.4 + random(seed, Math.floor(board), 142) * 0.22);
			moonlit(0.1);
			return;
		}
		// Logs, whose ends stand over each other at the corners.
		const half = isFront ? LONG : WIDE;
		const corner = Math.min(half - along, half + along);
		const row = (z - STONE) / 0.0617 + (isFront ? 0 : 0.5);
		const part = row - Math.floor(row);
		const grain = noise(along * 5, z * 90) * 0.13 + noise(along * 2.3 + Math.floor(row) * 7, 9) * 0.1;
		const round = part < 0.13 ? 0.18 : 0.62 + Math.sin(part * Math.PI) * 0.22 + part * 0.34;
		const isEnd = corner < 0.05 && Math.floor(row) % 2 === 0;
		of((isEnd ? 0.78 : 0.68) * round + grain * (part < 0.13 ? 0 : 1));
		if (corner > 0.05 && corner < 0.062) mix.to(dark, 0.6);
		moonlit(0.2 * part);
	};

	const picture = function* (
		[left, right, top, bottom]: readonly [number, number, number, number],
		detail: number,
		color: (from: Point, h: number, v: number, mix: Mix) => number,
	): Work {
		pen.save();
		pen.translate(site.x + left * site.size, site.y + top * site.size);
		yield* raster(
			pen,
			(right - left) * site.size,
			(bottom - top) * site.size,
			detail,
			(across, down) => (px, py, mix) => {
				const h = left + ((px + 0.5) * (right - left)) / across;
				const v = -(top + ((py + 0.5) * (bottom - top)) / down);
				return color([h * ACROSS + v * UP[0], h * ASIDE + v * UP[1], v * UP[2]], h, v, mix);
			},
		);
		pen.restore();
	};
	const { a, b } = typeof document === "undefined" ? { a: 1, b: 0 } : pen.getTransform();
	const scale = Math.max(1, Math.hypot(a, b));

	// First the ground around it: its shadow, the snow at its walls, the light from its windows.
	const [left, right, top, bottom] = [-1.75, 2.6, -0.55, 0.8];
	yield* picture([left, right, top, bottom], 0.6 * scale, (from, h, v, mix) => {
		let way = (from[2] - 0.18) / DOWN;
		let [x, y, z] = [0, 0, 0];
		for (let n = 0; n < 24; n++) {
			x = from[0] + LOOK[0] * way;
			y = from[1] + LOOK[1] * way;
			z = ground(x, y);
			const above = from[2] + LOOK[2] * way - z;
			if (above < 0.001) break;
			// Straight down to it where it is flat.
			way += Math.abs(x) > 1.2 || Math.abs(y) > 1.1 ? above / DOWN : above * 1.6;
		}
		const e = 0.01;
		const [dx, dy] = [(ground(x + e, y) - z) / e, (ground(x, y + e) - z) / e];
		const facing = Math.max(0, (LIGHT[2] - dx * LIGHT[0] - dy * LIGHT[1]) / Math.hypot(dx, dy, 1));
		const inShade = meets([x, y, z], LIGHT, HOUSE) || meets([x, y, z], LIGHT, FENCE) ? 1 - sun(x, y, z + 0.008) : 0;
		const free = eased(Math.max(Math.abs(x) - LONG, Math.abs(y) - WIDE), 0, 0.16);
		const glows = warmth(x, y, z) * (isDark ? 1 : 0.1);
		const edge = eased(h, left, left + 0.4) * eased(right - h, 0, 0.7) * eased(v + bottom, 0, 0.25);
		const path = y < -WIDE ? 1 - eased(Math.abs(x - pathAt(y)), 0.05, 0.12) : 0;
		const tread = path * (0.35 + 0.65 * eased(noise(x * 13, y * 13), -0.1, 0.35));
		const heap = Math.min(1, z / 0.03);
		mix.set(shade).to(hollow, inShade * (1 - free) * 0.8 + tread * 0.35);
		mix.to(bright, (1 - inShade) * heap * eased(facing, 0.15, 0.7) * (1 - tread));
		mix.to(wood, glows * (isDark ? 0.62 : 0.5));
		if (glows > 0.5) mix.to(white, (glows - 0.5) * 0.25);
		return edge * Math.min(1, Math.max(inShade * 0.8, heap * 0.9, tread * 0.75, glows * 0.9));
	});

	// Then itself, finer than the picture is, so that its edges are smooth.
	yield* picture([-1.75, 0.98, -1.12, 0.45], 1.2 * scale, (from, _h, _v, mix) => {
		const start: Point = [from[0] - LOOK[0] * 4, from[1] - LOOK[1] * 4, from[2] - LOOK[2] * 4];
		const span = meets(start, LOOK, HOUSE) ?? meets(start, LOOK, FENCE);
		if (!span) return 0;
		let [way, end] = span;
		let [x, y, z, isHit] = [0, 0, 0, false];
		for (let n = 0; n < 70 && way < end; n++) {
			x = start[0] + LOOK[0] * way;
			y = start[1] + LOOK[1] * way;
			z = start[2] + LOOK[2] * way;
			const far = near(x, y, z);
			if (far < 0.002) {
				isHit = true;
				break;
			}
			way += far;
		}
		if (!isHit || kind === Kind.Ground) return 0;
		const what = kind as What;
		const e = 0.004;
		const here = near(x, y, z);
		let [nx, ny, nz] = [near(x + e, y, z) - here, near(x, y + e, z) - here, near(x, y, z + e) - here];
		const size = Math.hypot(nx, ny, nz) || 1;
		[nx, ny, nz] = [nx / size, ny / size, nz / size];
		const facing = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
		const open = facing > 0.02 ? sun(x + nx * 0.008, y + ny * 0.008, z + nz * 0.008) : 0;
		// Darker where something is close by.
		const free = Math.min(1, 0.35 + near(x + nx * 0.09, y + ny * 0.09, z + nz * 0.09) * 7.2);
		const glows = z > WALL - 0.08 && nz > 0 ? 0 : warmth(x, y, z) * (isDark ? 1 : 0.1);
		const light = (0.3 + 0.2 * Math.max(0, nz) + facing * open * 1.15) * (0.55 + free * 0.45);
		switch (what) {
			case Kind.Snow:
				mix.set(hollow)
					.to(shade, free * 0.9 + 0.1)
					.to(bright, eased(facing * open, 0.05, 0.62));
				if (isDark) mix.to(white, eased(facing * open, 0.55, 0.95) * 0.5).to(wood, glows * 0.4);
				else mix.to(white, eased(facing * open, 0.5, 0.85));
				break;
			case Kind.Boards:
				mix.set(dark).to(wood, light * 0.6 + glows * 0.35);
				break;
			case Kind.Chimney: {
				const row = Math.floor(z / 0.032);
				const at = (x + y) / 0.05 + (row % 2) * 0.5;
				const isJoint = z / 0.032 - row < 0.16 || at - Math.floor(at) < 0.1;
				mix.set(dark).to(
					shade,
					isJoint ? 0.15 : light * (0.55 + random(seed + row, Math.floor(at) + 90, 143) * 0.35),
				);
				break;
			}
			case Kind.Firewood: {
				// Round ends, each with its own tone, over dark gaps.
				const row = Math.floor(z / 0.04);
				const at = y / 0.046 + (row % 2) * 0.5;
				const log = random(seed + row, Math.floor(at) + 70, 144);
				const out = Math.hypot(at - Math.floor(at) - 0.5, z / 0.04 - row - 0.5);
				mix.set(dark).to(wood, out > 0.46 ? 0 : out > 0.36 ? 0.2 : 0.42 + log * 0.25);
				if (!isDark && out < 0.36) mix.to(bright, 0.12 + log * 0.12);
				mix.to(wood, glows * 0.2);
				break;
			}
			case Kind.Step:
				mix.set(dark).to(shade, 0.35 + light * 0.4);
				if (nz > 0.6) mix.to(bright, 0.55);
				mix.to(wood, glows * 0.45);
				break;
			case Kind.Fence:
				if (nz > 0.6) mix.set(shade).to(bright, 0.4 + open * 0.6);
				else mix.set(dark).to(wood, light * 0.5);
				break;
			default: {
				const isFront = Math.abs(ny) > Math.abs(nx);
				wall(isFront, isFront ? x : y, z, Math.min(1.15, light * 1.25), mix);
			}
		}
		return 1;
	});

	// Icicles at the eaves.
	pen.fillStyle = blend(dim, shine, 0.6);
	for (let n = 0; n < 30; n++) {
		const luck = random(seed, n, 131);
		const at = -LONG - OUT + 0.02 + ((n + 0.5 * random(seed, n, 132)) / 30) * (2 * (LONG + OUT) - 0.03);
		const [x, y] = seen(site, [at, -WIDE - OUT, RIDGE - EAVE * SIN + 0.012]);
		const [wide, long] = [site.size * (0.005 + luck * 0.006), site.size * (0.014 + luck ** 3 * 0.08)];
		shape(pen, [x - wide, y, x + wide, y, x, y + long]);
	}
}

/** The lamp at the door, which flickers a little, and the light around the windows. */
export function hutLight(pen: Pen, { time, palette: { warm, shine } }: Moment, site: Site): void {
	const burning = 0.9 + 0.06 * Math.sin(time * 7.3) + 0.04 * Math.sin(time * 12.7 + 1);
	const [x, y] = seen(site, lamp);
	glow(pen, x, y, site.size * 0.3, warm, 0.5 * burning);
	glow(pen, x, y, site.size * 0.055, blend(warm, shine, 0.5), burning);
}

/** Light that hangs in the air before the lit windows. */
export function hutGlow(pen: Pen, site: Site, warm: string): void {
	for (const [side, holes] of [FRONT, GABLE].entries())
		for (const { at, up, wide } of holes) {
			const [x, y] = seen(site, side === 0 ? [at, -WIDE, up] : [LONG, at, up]);
			glow(pen, x, y, site.size * wide * 4, warm, 0.2);
		}
}
