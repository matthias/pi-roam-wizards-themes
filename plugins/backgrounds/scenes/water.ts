// Water that moves: waves on waves, worked out anew for every picture. Each point mirrors the sky or shows the water
// below it, by how it is tilted, and glitters where it is tilted so that it mirrors the sun.

import { eased, type Pen } from "./kit.ts";
import { type Color, Mix } from "./raster.ts";

const SIDE = 256;
const MASK = SIDE - 1;
type Waves = { readonly high: Float32Array; readonly aside: Float32Array; readonly along: Float32Array };
let kept: Waves | undefined;

/** A square of waves whose edges fit each other: their heights and how they are tilted. Most run one way, as wind does. */
function waves(): Waves {
	if (kept) return kept;
	const high = new Float32Array(SIDE * SIDE);
	const turns = Float32Array.from({ length: SIDE }, (_, n) => Math.sin((n / SIDE) * Math.PI * 2));
	for (let n = 0; n < 46; n++) {
		const long = 2 + 20 * (n / 46) ** 1.5;
		const way = Math.PI / 2 + Math.sin(n * 12.9898) * 0.95;
		const [kx, ky] = [Math.round(Math.cos(way) * long), Math.round(Math.sin(way) * long)];
		const much = 0.9 / Math.hypot(kx, ky) ** 1.15;
		const from = Math.floor(Math.abs(Math.sin(n * 78.233)) * SIDE);
		for (let y = 0; y < SIDE; y++)
			for (let x = 0; x < SIDE; x++) high[y * SIDE + x]! += turns[(kx * x + ky * y + from) & MASK]! * much;
	}
	// Water is round in the hollows and pointed on the crests.
	for (const [n, one] of high.entries()) high[n] = Math.exp(one * 0.75) - 1;
	const aside = new Float32Array(SIDE * SIDE);
	const along = new Float32Array(SIDE * SIDE);
	for (let y = 0; y < SIDE; y++)
		for (let x = 0; x < SIDE; x++) {
			const at = y * SIDE + x;
			aside[at] = (high[y * SIDE + ((x + 1) & MASK)]! - high[y * SIDE + ((x - 1) & MASK)]!) * 6;
			along[at] = (high[((y + 1) & MASK) * SIDE + x]! - high[((y - 1) & MASK) * SIDE + x]!) * 6;
		}
	kept = { high, aside, along };
	return kept;
}

/** How far a square reaches, against the height of the eye, for the swell, the waves on it and the ripples on them. */
const SWELL = 15;
const WAVES = 3.6;
const RIPPLES = 0.8;

/** How high the swell is at a place, about -0.6 to 1.5. */
export function swellAt(x: number, z: number, time: number): number {
	const { high } = waves();
	const [u, v] = [((x + time * 0.05) / SWELL) * SIDE, ((z + time * 0.3) / SWELL) * SIDE];
	const [left, top] = [Math.floor(u), Math.floor(v)];
	const [dx, dy] = [u - left, v - top];
	const at = (row: number, column: number) => high[((top + row) & MASK) * SIDE + ((left + column) & MASK)]!;
	return (at(0, 0) * (1 - dx) + at(0, 1) * dx) * (1 - dy) + (at(1, 0) * (1 - dx) + at(1, 1) * dx) * dy;
}

export type Shine = {
	/** Where it stands, of the height of the picture: aside from the middle, and over the horizon. */
	readonly x: number;
	readonly up: number;
	readonly color: Color;
	readonly much: number;
	/** How far to the sides it is seen on the water. */
	readonly wide: number;
};

export type Water = {
	readonly time: number;
	/** The sky it mirrors: over the horizon, and higher. */
	readonly low: Color;
	readonly high: Color;
	/** The water itself: where it is deep, where it faces us, and where light comes through a crest. */
	readonly deep: Color;
	readonly body: Color;
	readonly crest: Color;
	readonly foam: Color;
	/** How rough it is, about 0.6 to 1.4. */
	readonly rough: number;
	readonly lights: readonly Shine[];
};

/** Steps in the table of colors: by how much a point leans towards us or away, and by how high it is. */
const LEANS = 256;
const HIGHS = 64;
const packed = (red: number, green: number, blue: number) =>
	((255 << 24) | (Math.round(blue) << 16) | (Math.round(green) << 8) | Math.round(red)) >>> 0;

let table: { readonly key: string; readonly colors: Uint32Array } | undefined;
/** The color of water without glitter. Worked out once: then every point only looks it up. */
function colorsOf({ low, high, deep, body, crest }: Water): Uint32Array {
	const key = [low, high, deep, body, crest].join();
	if (table?.key === key) return table.colors;
	const colors = new Uint32Array(LEANS * HIGHS);
	const mix = new Mix();
	for (let row = 0; row < HIGHS; row++)
		for (let column = 0; column < LEANS; column++) {
			// Undone in `flow`: lean -0.6 to 1.4, lift -1 to 2.2.
			const lean = (column / LEANS) * 2 - 0.6;
			const lift = (row / HIGHS) * 3.2 - 1;
			// The flatter we look at it, the more it mirrors.
			const mirrors = Math.max(0.1, Math.min(0.97, 0.98 - lean * 1.5));
			mix.set(deep).to(body, 0.3 + lean * 0.42 + lift * 0.2);
			mix.to(crest, Math.min(0.5, Math.max(0, lift - 0.25) * Math.max(0, lean - 0.2) * 1.4));
			const mirrored = new Mix().set(low).to(high, lean * 1.3 + 0.05);
			mix.to([mirrored.red, mirrored.green, mirrored.blue], mirrors);
			colors[row * LEANS + column] = packed(mix.red, mix.green, mix.blue);
		}
	table = { key, colors };
	return colors;
}

/** Tilts of the swell at a few points of a row. It is wide, so those are enough. */
const COARSE = 4;
/** Ripples run across the waves, but not at a right angle: that would look woven. */
const [TURN_X, TURN_Z] = [Math.cos(1.13), Math.sin(1.13)];

/** Fills `data` with water from the horizon down: `across` by `down`, where `unit` pixels are the height of the picture. */
function flow(data: Uint32Array, across: number, down: number, unit: number, water: Water): void {
	const { high, aside, along } = waves();
	const { time, foam, rough, lights } = water;
	const colors = colorsOf(water);
	const points = Math.ceil(across / COARSE) + 2;
	const [tiltX, tiltZ, lifted] = [new Float32Array(points), new Float32Array(points), new Float32Array(points)];
	const [whiteRed, whiteGreen, whiteBlue] = foam;
	const caps = 1.75 - rough * 0.32;
	for (let y = 0; y < down; y++) {
		const below = (y + 0.6) / unit;
		const z = 1 / below;
		// How much water one row covers: what is smaller than that is not seen as a wave but as roughness.
		const covers = (z * z) / unit;
		const seen = (long: number) => 1 / (1 + (covers / long) ** 2);
		const [seenMiddle, seenSmall] = [seen(0.3), seen(0.06)];
		const [big, middle, small] = [seen(1.1) * 0.13 * rough, seenMiddle * 0.17 * rough, seenSmall * 0.15 * rough];
		const sharp = 1 / (0.0035 + 0.0165 * (1 - seenMiddle) + 0.016 * (1 - seenSmall));
		const step = z / unit;
		const from = (-across / 2) * step;
		const row = ((z + time * 0.3) / SWELL) * SIDE;
		const top = Math.floor(row);
		const share = row - top;
		const [one, other] = [(top & MASK) * SIDE, ((top + 1) & MASK) * SIDE];
		for (let n = 0; n < points; n++) {
			const place = ((from + n * COARSE * step + time * 0.05) / SWELL) * SIDE;
			const left = Math.floor(place);
			const part = place - left;
			const [a, b] = [left & MASK, (left + 1) & MASK];
			const [oneA, oneB] = [(1 - part) * (1 - share), part * (1 - share)];
			const [otherA, otherB] = [(1 - part) * share, part * share];
			const read = (of: Float32Array) =>
				of[one + a]! * oneA + of[one + b]! * oneB + of[other + a]! * otherA + of[other + b]! * otherB;
			tiltX[n] = read(aside) * big;
			tiltZ[n] = read(along) * big;
			lifted[n] = read(high);
		}
		const waveRow = (Math.floor(((z + time * 0.19) / WAVES) * SIDE) & MASK) * SIDE;
		// Far from 0, so that cutting off the rest always rounds down.
		const waveAt = ((from - time * 0.06) / WAVES) * SIDE + SIDE * 4096;
		const waveStep = (step / WAVES) * SIDE;
		const rippleAcross = ((from * TURN_X + z * TURN_Z + time * 0.03) / RIPPLES) * SIDE + SIDE * 4096;
		const rippleAlong = ((z * TURN_X - from * TURN_Z + time * 0.13) / RIPPLES) * SIDE + SIDE * 4096;
		const [acrossStep, alongStep] = [((step * TURN_X) / RIPPLES) * SIDE, ((-step * TURN_Z) / RIPPLES) * SIDE];
		const isNear = z < 9;
		const start = y * across;
		for (let x = 0; x < across; x++) {
			const n = x >> 2;
			const part = (x & 3) / COARSE;
			const wave = waveRow + ((waveAt + x * waveStep) & MASK);
			const ripple = ((rippleAlong + x * alongStep) & MASK) * SIDE + ((rippleAcross + x * acrossStep) & MASK);
			// Over 0: it leans towards us.
			const facing = tiltZ[n]! + (tiltZ[n + 1]! - tiltZ[n]!) * part + along[wave]! * middle + along[ripple]! * small;
			const lift = lifted[n]! + (lifted[n + 1]! - lifted[n]!) * part + high[wave]! * 0.34;
			let column = ((below + facing + 0.6) * (LEANS / 2)) | 0;
			let level = ((lift + 1) * (HIGHS / 3.2)) | 0;
			if (column < 0) column = 0;
			else if (column >= LEANS) column = LEANS - 1;
			if (level < 0) level = 0;
			else if (level >= HIGHS) level = HIGHS - 1;
			let color = colors[level * LEANS + column]!;
			if (isNear && lift > caps) {
				// Foam on the highest crests, torn by the ripples.
				const torn = Math.max(0, Math.min(1, high[ripple]! * 0.5 + 0.45));
				color = mixed(
					color,
					whiteRed,
					whiteGreen,
					whiteBlue,
					eased(lift - caps, 0, 0.7) * torn * (1 - z / 9) * 0.9,
				);
			}
			data[start + x] = color;
		}
		for (const { x: at, up: stands, color, much, wide } of lights) {
			const middleX = across / 2 + at * unit;
			const [first, last] = [Math.max(0, Math.ceil(middleX - wide * unit)), Math.min(across, middleX + wide * unit)];
			const needed = (stands - below) * 0.36;
			const [red, green, blue] = color;
			for (let x = first; x < last; x++) {
				const n = x >> 2;
				const part = (x & 3) / COARSE;
				const wave = waveRow + ((waveAt + x * waveStep) & MASK);
				const ripple = ((rippleAlong + x * alongStep) & MASK) * SIDE + ((rippleAcross + x * acrossStep) & MASK);
				const dz =
					needed -
					(tiltZ[n]! + (tiltZ[n + 1]! - tiltZ[n]!) * part + along[wave]! * middle + along[ripple]! * small);
				const offZ = dz * dz * sharp;
				if (offZ > 5) continue;
				const beside = (x - middleX) / unit;
				const dx =
					beside * 0.62 -
					(tiltX[n]! + (tiltX[n + 1]! - tiltX[n]!) * part + aside[wave]! * middle + aside[ripple]! * small);
				const off = dx * dx * 1.7 * sharp + offZ;
				if (off > 5) continue;
				const edge = beside / wide;
				// Down to nothing where it is cut off.
				const glint = (much * (1 - edge * edge) * (1 - off / 5)) / (1 + off * off * 1.4);
				data[start + x] = mixed(data[start + x]!, red, green, blue, glint);
			}
		}
	}
}

function mixed(color: number, red: number, green: number, blue: number, share: number): number {
	const r = color & 255;
	const g = (color >> 8) & 255;
	const b = (color >> 16) & 255;
	return (
		(255 << 24) |
		((b + (blue - b) * share) << 16) |
		((g + (green - g) * share) << 8) |
		((r + (red - r) * share) & 255)
	);
}

type Paper = {
	readonly own: HTMLCanvasElement;
	readonly pen: CanvasRenderingContext2D;
	readonly picture: ImageData;
	readonly data: Uint32Array;
};
const PAPERS = new WeakMap<object, Paper>();
/** Pixels it has at most across: it is soft anyway, and made anew for every picture. */
const ACROSS = 600;

/** Paints water over the whole width from `top` to the bottom. */
export function paintWater(pen: Pen, width: number, height: number, top: number, water: Water): void {
	const isSeen = typeof document !== "undefined";
	const { a, b } = isSeen ? pen.getTransform() : { a: 1, b: 0 };
	const across = isSeen ? Math.min(ACROSS, Math.round(width * Math.hypot(a, b) * 0.75)) : 60;
	const scale = across / width;
	const down = Math.max(2, Math.ceil((height - top) * scale));
	if (!isSeen) {
		const data = new Uint32Array(across * down);
		flow(data, across, down, height * scale, water);
		for (let n = 0; n < across * down; n++) {
			const parts = [data[n]! & 255, (data[n]! >> 8) & 255, (data[n]! >> 16) & 255].map((part) =>
				part.toString(16).padStart(2, "0"),
			);
			pen.fillStyle = `#${parts.join("")}`;
			pen.fillRect((n % across) / scale, top + Math.floor(n / across) / scale, 1 / scale, 1 / scale);
		}
		return;
	}
	let paper = PAPERS.get(pen.canvas);
	if (paper?.own.width !== across || paper.own.height !== down) {
		const own = document.createElement("canvas");
		own.width = across;
		own.height = down;
		const ownPen = own.getContext("2d")!;
		const picture = ownPen.createImageData(across, down);
		paper = { own, pen: ownPen, picture, data: new Uint32Array(picture.data.buffer) };
		PAPERS.set(pen.canvas, paper);
	}
	flow(paper.data, across, down, height * scale, water);
	paper.pen.putImageData(paper.picture, 0, 0);
	pen.imageSmoothingEnabled = true;
	// The finer ways to enlarge it take longer than the water itself.
	pen.imageSmoothingQuality = "low";
	pen.drawImage(paper.own, 0, top, width, down / scale);
}
