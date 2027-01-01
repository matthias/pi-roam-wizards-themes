// A curvy road as an arcade racer had it: built line by line in large pixels, with striped verges and kerbs, signs and palms
// that grow as they come, and a sports car that leans into the bends. At night in neon, towards a city.

import { alpha } from "../../kit/tokens.ts";
import { blend, eased, type Moment, type Pen, random, stamp, TURN, wrapped } from "./kit.ts";
import { dithered, inPixels, line, mesh, spot, sprite, write } from "./pixel.ts";

/** Lines the picture has. */
const LINES = 216;
/** Of the road, in its own meters: half its width, the middle of an outer lane, and the length of one piece. */
export const HALF = 5.6;
export const LANE = 3.7;
export const PIECE = 6;
const AHEAD = 58;
const EYE = 3.1;
/** Where the car drives, ahead of the eye. */
export const CAR = 6.6;
/** Meters a second. */
const PACE = 26;
export const STAGE = 1500;
/** The piece of a stage with the gate over it. */
export const GATE = 60;

/** The bends of the road. How far it has turned until z, and gone aside: smooth, wherever it is looked at from. */
const BENDS = [
	{ much: 0.6, long: 74, phase: 1 },
	{ much: 0.42, long: 47, phase: 2.3 },
	{ much: 0.35, long: 170, phase: 0.7 },
] as const;
const sum = (of: (bend: (typeof BENDS)[number]) => number) => BENDS.reduce((all, bend) => all + of(bend), 0);
const bendAt = (z: number, seed: number) => sum(({ much, long, phase }) => much * Math.sin(z / long + seed * phase));
const turnedAt = (z: number, seed: number) =>
	sum(({ much, long, phase }) => -much * long * Math.cos(z / long + seed * phase));
const asideAt = (z: number, seed: number) =>
	sum(({ much, long, phase }) => -much * long * long * Math.sin(z / long + seed * phase));
const SHARP = 0.0058;
const heightAt = (z: number, seed: number) => 5.2 * Math.sin(z / 88 + seed * 1.7) + 2.4 * Math.sin(z / 47 + seed * 3.1);

type Paint = {
	readonly isDark: boolean;
	readonly sky: string;
	readonly verge: string;
	readonly pink: string;
	readonly warm: string;
	readonly deep: string;
	readonly shine: string;
	/** What the distance goes over into. */
	readonly haze: string;
	readonly leaf: string;
	readonly leafLit: string;
};

function paintOf({ palette }: Moment): Paint {
	const { isDark, inks, warm, deep, shine } = palette;
	const [sky, verge, pink] = inks;
	return {
		isDark,
		sky,
		verge,
		pink,
		warm,
		deep,
		shine,
		haze: isDark ? blend(blend(sky, pink, 0.55), warm, 0.15) : blend(blend(pink, warm, 0.5), shine, 0.35),
		// Not too dark by day: names stand over it.
		leaf: isDark ? blend(verge, deep, 0.6) : blend(verge, deep, 0.34),
		leafLit: isDark ? blend(verge, pink, 0.35) : blend(verge, warm, 0.22),
	};
}

function sky(pen: Pen, across: number, down: number, paint: Paint): void {
	const { isDark, sky: air, pink, warm, deep, shine, haze } = paint;
	dithered(
		pen,
		across,
		down,
		isDark
			? [
					[0, blend(deep, air, 0.35)],
					[0.45, air],
					[0.74, blend(air, pink, 0.55)],
					[1, haze],
				]
			: [
					[0, blend(air, deep, 0.16)],
					[0.3, air],
					[0.58, blend(air, pink, 0.6)],
					[0.8, blend(pink, warm, 0.55)],
					[1, blend(warm, shine, 0.5)],
				],
		18,
	);
	// Low, large, and cut into bands towards the ground.
	const radius = Math.round(down * 0.34);
	const [x, y] = [Math.round(across * 0.5), Math.round(down * 0.8)];
	for (let row = -radius; row <= down - y; row++) {
		const share = (row + radius) / (radius * 2);
		if (share > 0.42 && (row + radius) % 7 < (share - 0.36) * 8) continue;
		const half = Math.round(Math.sqrt(Math.max(0, radius * radius - row * row)));
		for (let at = -half; at <= half; at++) {
			const isLow = share + (mesh(at + 64, row + 64) - 0.5) * 0.22 > 0.4;
			pen.fillStyle = isDark
				? blend(isLow ? pink : warm, air, 0.12)
				: blend(isLow ? blend(warm, pink, 0.45) : warm, shine, isLow ? 0.2 : 0.55);
			pen.fillRect(x + at, y + row, 1, 1);
		}
	}
}

const ROUND = 512;

/** Long flat clouds, lit from below. */
function clouds(pen: Pen, seed: number, { isDark, sky: air, pink, shine, warm }: Paint): void {
	for (let n = 0; n < 15; n++) {
		const [x, y] = [random(seed, n, 1) * ROUND, 4 + random(seed, n, 2) * 46];
		const long = 14 + random(seed, n, 3) * 44;
		for (let row = 0; row < 5; row++) {
			const half = (long / 2) * [0.35, 0.7, 1, 0.8, 0.42][row]!;
			pen.fillStyle = isDark
				? blend(air, pink, 0.16 + row * 0.07)
				: blend(blend(shine, air, 0.12), row > 2 ? blend(pink, warm, 0.4) : shine, 0.62);
			for (const around of [-ROUND, 0, ROUND])
				pen.fillRect(Math.round(x - half + around + row * 2), Math.round(y) + row, Math.round(half * 2), 1);
		}
	}
}

/** Mountains with a lit and a shaded side; they go round, so the right end meets the left one. */
function range(pen: Pen, seed: number, tall: number, lit: string, dark: string, haze: string, rough: number): void {
	const up: number[] = [];
	for (let x = 0; x < ROUND; x++) {
		const turn = (x / ROUND) * TURN;
		let high = 0.42;
		for (const [often, much] of [
			[3, 0.2],
			[7, 0.16],
			[13, 0.11 * rough],
			[29, 0.06 * rough],
		] as const)
			high += Math.abs(Math.sin(turn * often * 0.5 * 2 + random(seed, often) * TURN)) * much - much / 2;
		up.push(Math.max(3, high * tall));
	}
	for (let x = 0; x < ROUND; x++) {
		const top = Math.round(tall - up[x]!);
		// The light comes from the sun in the middle: sides that fall to the right are in the shade.
		const slope = up[(x + 3) % ROUND]! - up[wrapped(x - 3, ROUND)]!;
		for (let y = top; y < tall; y++) {
			const fold = Math.sin(x * 0.19 + (y - top) * 0.33 + seed) * 1.4;
			const isLit = slope + fold > mesh(x, y) * 2 - 1;
			const low = eased((y - top) / tall, 0.05, 0.85) * 0.75;
			pen.fillStyle = low > mesh(x, y) * 0.9 + 0.06 ? blend(isLit ? lit : dark, haze, 0.55) : isLit ? lit : dark;
			pen.fillRect(x, y, 1, 1);
		}
	}
}

function city(pen: Pen, seed: number, tall: number, { deep, sky: air, pink, warm, shine }: Paint): void {
	for (const row of [0, 1])
		for (let n = 0, x = ROUND * 0.22; x < ROUND * 0.8; n++) {
			const wide = 7 + Math.floor(random(seed, n, 30 + row) * 11);
			const middle = 1 - Math.abs(x - ROUND * 0.5) / (ROUND * 0.32);
			const high = Math.round((0.2 + Math.max(0, middle) * 0.62 * (0.45 + random(seed, n, 32 + row) * 0.75)) * tall);
			pen.fillStyle = blend(row === 0 ? blend(air, pink, 0.35) : blend(deep, air, 0.55), pink, 0.12);
			pen.fillRect(Math.round(x), tall - high, wide, high);
			if (random(seed, n, 40) > 0.6) pen.fillRect(Math.round(x + wide / 2), tall - high - 6, 1, 6);
			for (let y = tall - high + 2; y < tall - 2; y += 3)
				for (let at = 1; at < wide - 1; at += 2) {
					const light = random(seed + n * 31 + row, y, at);
					if (light < 0.56) continue;
					pen.fillStyle = blend(light > 0.93 ? pink : light > 0.86 ? shine : warm, deep, row === 0 ? 0.45 : 0.15);
					pen.fillRect(Math.round(x) + at, y, 1, 1);
				}
			x += wide + (row === 0 ? 0 : 2 + random(seed, n, 34) * 6);
		}
}

const PALM = [84, 112] as const;
function palm(pen: Pen, { leaf, leafLit, deep, warm, pink, isDark }: Paint, kind: number): void {
	const bark = isDark ? blend(deep, pink, 0.22) : blend(deep, warm, 0.7);
	const bent = kind === 0 ? 11 : -7;
	const topX = 42 + bent;
	for (let y = 111; y > 32; y--) {
		const share = (111 - y) / 79;
		const x = 42 + bent * share ** 1.7;
		const wide = Math.round(6 - share * 2.6);
		pen.fillStyle = y % 5 === 0 ? blend(bark, deep, 0.6) : bark;
		pen.fillRect(Math.round(x - wide / 2), y, wide, 1);
		pen.fillStyle = blend(bark, isDark ? pink : warm, 0.45);
		pen.fillRect(Math.round(x - wide / 2), y, 1, 1);
	}
	const leaves = [-3.05, -2.65, -2.2, -1.75, -1.3, -0.85, -0.4, -0.02, 0.42, 2.75];
	leaves.forEach((way, n) => {
		const long = 27 + random(kind, n, 4) * 11;
		const color = n % 3 === 1 ? leafLit : n % 3 === 0 ? leaf : blend(leaf, leafLit, 0.5);
		let [x, y] = [topX, 32];
		for (let step = 0; step < long; step++) {
			const share = step / long;
			x += Math.cos(way) * (1 - share * 0.3);
			y += Math.sin(way) * (1 - share * 0.75) + share * 1.35;
			pen.fillStyle = color;
			pen.fillRect(Math.round(x), Math.round(y), 2, 2);
			// What hangs from it.
			if (step > 4 && step % 2 === 0) {
				const hang = 8 * Math.sin(Math.min(1, share * 1.25) * Math.PI) + 2;
				line(pen, x, y, x - Math.cos(way) * 2.5, y + hang);
			}
		}
	});
	pen.fillStyle = blend(bark, warm, 0.35);
	for (const [x, y] of [
		[-3, 35],
		[2, 36],
		[0, 38],
	] as const)
		spot(pen, topX + x, y, 2);
}

const BUSH = [46, 20] as const;
function bush(pen: Pen, { leaf, leafLit, pink, warm }: Paint, seed: number): void {
	for (let n = 0; n < 13; n++) {
		const [x, y] = [6 + random(seed, n, 5) * 34, 19 - random(seed, n, 6) * 9];
		pen.fillStyle = n % 2 === 0 ? leaf : blend(leaf, leafLit, 0.45);
		spot(pen, x, y, 4 + random(seed, n, 7) * 3);
	}
	for (let n = 0; n < 30; n++) {
		pen.fillStyle = n % 4 === 0 ? pink : n % 7 === 0 ? warm : leafLit;
		pen.fillRect(Math.round(4 + random(seed, n, 8) * 38), Math.round(7 + random(seed, n, 9) * 9), 1, 1);
	}
}

const BOARD = [40, 34] as const;
/** Arrows for a bend; `way` is 1 to the right. */
function board(pen: Pen, { deep, shine, warm, pink, isDark }: Paint, way: number): void {
	pen.fillStyle = blend(deep, shine, 0.25);
	pen.fillRect(8, 22, 2, 12);
	pen.fillRect(30, 22, 2, 12);
	pen.fillStyle = isDark ? deep : blend(shine, warm, 0.1);
	pen.fillRect(0, 3, 40, 20);
	pen.fillStyle = isDark ? pink : blend(pink, warm, 0.35);
	for (let at = 0; at < 3; at++)
		for (let row = 0; row < 14; row++) {
			const point = row < 7 ? row : 13 - row;
			pen.fillRect(way > 0 ? 4 + at * 12 + point : 32 - at * 12 - point, 6 + row, 5, 1);
		}
}

const SIGN = [64, 58] as const;
/** A large sign with a view of the coast. */
function sign(pen: Pen, paint: Paint, kind: number): void {
	const { deep, shine, warm, pink, sky: air, verge, isDark } = paint;
	pen.fillStyle = blend(deep, shine, 0.15);
	pen.fillRect(12, 36, 3, 22);
	pen.fillRect(49, 36, 3, 22);
	pen.fillRect(0, 0, 64, 38);
	pen.fillStyle = kind === 0 ? blend(pink, warm, 0.2) : blend(air, pink, 0.25);
	pen.fillRect(2, 2, 60, 34);
	pen.fillStyle = warm;
	spot(pen, kind === 0 ? 44 : 20, 20, 9);
	pen.fillStyle = kind === 0 ? blend(air, deep, 0.35) : verge;
	pen.fillRect(2, 24, 60, 12);
	pen.fillStyle = isDark ? pink : shine;
	for (let n = 0; n < 5; n++) pen.fillRect(6 + n * 11, 27 + (n % 3) * 3, 8, 1);
	pen.fillStyle = deep;
	line(pen, kind === 0 ? 16 : 48, 30, kind === 0 ? 19 : 45, 12, 2);
	const top = kind === 0 ? 19 : 45;
	for (const way of [-1, 1]) {
		line(pen, top, 12, top + way * 5, 9);
		line(pen, top + way * 5, 9, top + way * 9, 13);
		line(pen, top, 12, top + way * 6, 14);
		line(pen, top + way * 6, 14, top + way * 7, 18);
	}
}

const LAMP = [30, 74] as const;
function lamp(pen: Pen, { deep, shine, warm, isDark }: Paint, way: number): void {
	pen.fillStyle = blend(deep, shine, isDark ? 0.2 : 0.3);
	pen.fillRect(way > 0 ? 3 : 25, 5, 2, 69);
	line(pen, way > 0 ? 4 : 26, 5, way > 0 ? 24 : 6, 2, 2);
	pen.fillStyle = isDark ? warm : shine;
	pen.fillRect(way > 0 ? 18 : 3, 3, 9, 3);
}

const COUPE = [58, 30] as const;
type Coat = { readonly body: string; readonly lit: string; readonly shade: string };

/** The car from behind; `lean` moves its roof aside. */
function coupe(
	pen: Pen,
	{ deep, shine, warm, pink, isDark, sky: air }: Paint,
	{ body, lit, shade }: Coat,
	lean: number,
): void {
	const row = (y: number, x: number, wide: number, color: string, high = 1) => {
		pen.fillStyle = color;
		for (let n = 0; n < high; n++) pen.fillRect(x + Math.round((lean * (27 - y - n)) / 7), y + n, wide, 1);
	};
	pen.fillStyle = alpha(deep, 0.55);
	pen.fillRect(3, 27, 52, 3);
	for (const x of [4, 44]) {
		row(18, x, 10, deep, 11);
		row(20, x + 2, 1, blend(deep, shine, 0.25), 8);
	}
	// Roof and rear window.
	for (let n = 0; n < 9; n++) row(1 + n, 19 - n, 20 + n * 2, n === 0 ? lit : body);
	for (let n = 0; n < 6; n++)
		row(3 + n, 20 - n, 18 + n * 2, blend(isDark ? deep : blend(deep, air, 0.25), air, n / 9));
	row(4, 23, 7, blend(air, shine, 0.6));
	row(5, 21, 7, blend(air, shine, 0.45));
	for (const y of [6, 8]) row(y, 21, 16, blend(deep, air, 0.3));
	// Deck, wing, and flanks.
	row(10, 8, 42, lit);
	row(11, 5, 48, body, 3);
	row(8, 3, 52, lit);
	row(9, 3, 52, shade);
	row(9, 9, 3, shade, 3);
	row(9, 46, 3, shade, 3);
	row(14, 3, 52, body, 7);
	row(14, 3, 52, lit);
	row(21, 4, 50, shade, 3);
	// Lights across the back.
	row(15, 6, 46, deep, 5);
	for (const x of [7, 37]) {
		row(16, x, 14, isDark ? blend(pink, warm, 0.45) : blend(pink, warm, 0.25), 3);
		row(17, x, 14, isDark ? warm : blend(warm, shine, 0.3));
	}
	for (let x = 9; x < 21; x += 3) {
		row(16, x, 1, deep, 3);
		row(16, x + 30, 1, deep, 3);
	}
	row(16, 24, 10, blend(shine, warm, 0.2), 3);
	row(17, 25, 8, blend(deep, shine, 0.4));
	row(22, 14, 30, deep, 3);
	for (const x of [17, 21, 34, 38]) row(23, x, 3, blend(deep, shine, 0.55), 2);
}

const VAN = [44, 44] as const;
function van(pen: Pen, { deep, shine, warm, pink, sky: air }: Paint, { body, lit, shade }: Coat): void {
	const bar = (x: number, y: number, wide: number, high: number, color: string) => {
		pen.fillStyle = color;
		pen.fillRect(x, y, wide, high);
	};
	bar(1, 40, 42, 4, alpha(deep, 0.55));
	bar(3, 34, 8, 9, deep);
	bar(33, 34, 8, 9, deep);
	bar(2, 2, 40, 35, body);
	bar(3, 1, 38, 1, lit);
	bar(2, 2, 1, 35, lit);
	bar(39, 2, 3, 35, shade);
	bar(6, 5, 32, 12, blend(deep, air, 0.35));
	bar(8, 6, 9, 3, blend(air, shine, 0.5));
	bar(21, 2, 2, 33, shade);
	bar(2, 23, 40, 3, blend(body, shine, 0.45));
	bar(3, 29, 5, 5, blend(pink, warm, 0.4));
	bar(36, 29, 5, 5, blend(pink, warm, 0.4));
	bar(16, 30, 12, 4, shine);
	bar(2, 36, 40, 3, shade);
}

/** Pixels of the window in one of the picture's. */
export const pixelOf = (height: number) => Math.max(1, Math.round(height / LINES));

/**
 * Where the picture is on the road, and how far aside its eye. The game (`play/road.ts`) drives it: the picture behind the
 * page goes along.
 */
export const course = { seed: 0, here: 0, aside: 0 };

const leadOf = (seed: number) => seed * 0.37;
const slopeAt = (here: number, lead: number) => (heightAt(here + 60, lead) - heightAt(here, lead)) / 60;
/** The line of the horizon. */
const levelAt = (here: number, lead: number, down: number) =>
	Math.round(Math.round(down * 0.47) + slopeAt(here, lead) * 70);

/** How sharp the road bends there, about -1 to 1. */
export const bendOf = (z: number, seed: number) => bendAt(z, leadOf(seed));

/** Where a place on the road is in the picture, and how many pixels a meter has there. */
export function viewOf({ here, seed, aside }: typeof course, across: number, down: number) {
	const lead = leadOf(seed);
	const lens = down * 0.94;
	const eye = heightAt(here, lead) + EYE;
	const slope = slopeAt(here, lead);
	const level = levelAt(here, lead, down);
	const heading = turnedAt(here, lead);
	const from = asideAt(here, lead);
	return (z: number) => {
		const away = Math.max(0.8, z - here);
		const scale = lens / away;
		const bent = SHARP * (asideAt(z, lead) - from - heading * (z - here));
		return {
			x: across / 2 + (bent - aside) * scale,
			y: level + (eye + slope * away - heightAt(z, lead)) * scale,
			scale,
			away,
		};
	};
}

/** The coat of the car one drives, and of the one that is worth more. */
export const MINE = 4;
export const RARE = 5;
function coatOf(coat: number, { isDark, sky: air, verge, pink, warm, deep, shine }: Paint): Coat {
	const of = (body: string, lit = 0.45, shade = 0.45): Coat => ({
		body,
		lit: blend(body, shine, lit),
		shade: blend(body, deep, shade),
	});
	return [
		of(warm),
		of(blend(air, deep, 0.2)),
		of(blend(shine, deep, 0.12), 1, 0.35),
		of(blend(verge, deep, 0.2)),
		of(blend(pink, warm, isDark ? 0.18 : 0.32), 0.5, 0.5),
		of(blend(warm, shine, 0.4), 0.8, 0.3),
	][coat]!;
}

/** A car or a van from behind, with its foot at a place. */
export function vehicle(
	pen: Pen,
	moment: Moment,
	{ coat, isVan, lean = 0 }: { readonly coat: number; readonly isVan: boolean; readonly lean?: number },
	foot: { readonly x: number; readonly y: number; readonly width: number; readonly opacity?: number },
): void {
	const paint = paintOf(moment);
	if (isVan) sprite(pen, moment, `van ${coat}`, VAN, (own) => van(own, paint, coatOf(coat, paint)), foot);
	else sprite(pen, moment, `car ${coat} ${lean}`, COUPE, (own) => coupe(own, paint, coatOf(coat, paint), lean), foot);
}

export function road(pen: Pen, moment: Moment): void {
	const size = pixelOf(moment.height);
	inPixels(pen, moment, size, (own, across, down) => drive(own, moment, across, down));
}

function drive(pen: Pen, moment: Moment, across: number, down: number): void {
	const { time, density, seed } = moment;
	const paint = paintOf(moment);
	const { isDark, pink, warm, deep, shine, verge, haze, sky: air } = paint;
	const { isPlayed = false } = moment;
	const lead = leadOf(seed);
	if (!isPlayed) Object.assign(course, { seed, here: time * PACE });
	const { here } = course;
	const curve = bendAt(here + 26, lead);
	const horizon = Math.round(down * 0.47);

	// The mean of the hills around, so that the view does not rock.
	const level = levelAt(here, lead, down);
	const heading = turnedAt(here, lead);
	stamp(pen, moment, "sky", [across, horizon + 24], (own) => sky(own, across, horizon + 24, paint), {
		x: 0,
		y: level - horizon - 12,
	});
	pen.fillStyle = blend(isDark ? deep : air, isDark ? air : deep, isDark ? 0.35 : 0.16);
	if (level - horizon - 12 > 0) pen.fillRect(0, 0, across, level - horizon - 12);
	if (isDark)
		for (let n = 0; n < 70; n++) {
			const [x, y] = [random(seed, n, 60), random(seed, n, 61)];
			pen.fillStyle = alpha(shine, (1 - y) * (0.35 + 0.35 * Math.sin(time * 0.9 + n)));
			pen.fillRect(Math.round(x * across), Math.round(y * horizon * 0.62), 1, 1);
		}
	const layer = (name: string, tall: number, foot: number, near: number, draw: (own: Pen) => void) => {
		const from = -wrapped(heading * near + ROUND / 2 - across / 2, ROUND);
		for (let x = Math.round(from); x < across; x += ROUND)
			stamp(pen, moment, name, [ROUND, tall], draw, { x, y: Math.round(foot - tall) });
	};
	layer("clouds", 60, level - horizon * 0.28, 0.35 + time * 0, (own) => clouds(own, seed, paint));
	layer("far", 44, level + 4, 0.7, (own) =>
		range(
			own,
			seed,
			44,
			isDark ? blend(air, pink, 0.36) : blend(blend(air, pink, 0.55), shine, 0.22),
			isDark ? blend(air, deep, 0.2) : blend(blend(air, pink, 0.4), deep, 0.22),
			haze,
			1,
		),
	);
	if (isDark) layer("city", 52, level + 4, 1, (own) => city(own, seed, 52, paint));
	layer("near", 24, level + 7, 1.3, (own) =>
		range(
			own,
			seed + 9,
			24,
			isDark ? blend(verge, deep, 0.35) : blend(verge, blend(air, pink, 0.4), 0.42),
			isDark ? blend(verge, deep, 0.62) : blend(blend(verge, deep, 0.35), pink, 0.2),
			haze,
			0.5,
		),
	);

	const first = Math.floor(here / PIECE);
	/** The car stays in the middle lane, and a little away from whom it overtakes. */
	const others = Array.from({ length: 5 }, (_, n) => {
		const slow = 9 + random(seed, n, 70) * 8;
		const span = 330;
		const gone = n * 66 + 40 - time * (PACE - slow);
		const round = Math.floor(gone / span);
		return {
			away: gone - round * span + 1.5,
			side: random(seed + n, wrapped(round, 997), 71) < 0.5 ? -1 : 1,
			kind: Math.floor(random(seed + n, wrapped(round, 997), 72) * 5),
		};
	});
	const aside =
		others.reduce((all, { away, side }) => all - side * eased(1 - Math.abs(away - CAR - 5) / 34) * 1.15, 0) +
		Math.sin(time * 0.33) * 0.4 -
		curve * 0.75;
	const camera = isPlayed ? course.aside : aside * 0.72;

	const placeAt = viewOf({ here, seed, aside: camera }, across, down);
	const asphalt = isDark ? blend(deep, air, 0.55) : blend(blend(deep, shine, 0.34), pink, 0.1);
	const spots = Array.from({ length: AHEAD + 1 }, (_, n) => placeAt((first + n) * PIECE));

	const ground = (n: number) => {
		const [near, next] = [spots[n]!, spots[n + 1]!];
		const [from, to] = [Math.max(0, Math.round(next.y)), Math.min(down, Math.round(near.y))];
		for (let y = from; y < to; y++) {
			const share = (near.y - y - 0.5) / Math.max(0.01, near.y - next.y);
			// Straight in depth is not straight on the picture.
			const away = 1 / (1 / near.away + (1 / next.away - 1 / near.away) * share);
			const z = here + away;
			const x = near.x + (next.x - near.x) * share;
			const scale = near.scale + (next.scale - near.scale) * share;
			const far = Math.min(1, away / (AHEAD * PIECE));
			const faint = isDark ? far ** 0.8 * 0.75 : far ** 0.9 * 0.8;
			const beam = isDark ? eased(1 - away / 46) * 0.3 : 0;
			const of = (color: string) => blend(blend(color, warm, beam), haze, faint);
			const bar = (left: number, right: number, color: string) => {
				const at = Math.round(x + left * scale);
				pen.fillStyle = color;
				pen.fillRect(at, y, Math.max(1, Math.round(x + right * scale) - at), 1);
			};
			const isEven = Math.floor(z / 9) % 2 === 0;
			const isKerb = Math.floor(z / 4.5) % 2 === 0;
			pen.fillStyle = of(
				isDark
					? blend(verge, deep, isEven ? 0.45 : 0.66)
					: isEven
						? blend(verge, warm, 0.1)
						: blend(verge, deep, 0.13),
			);
			pen.fillRect(0, y, across, 1);
			bar(-HALF * 1.34, HALF * 1.34, of(isDark ? blend(deep, pink, 0.16) : blend(warm, shine, 0.45)));
			bar(
				-HALF * 1.14,
				HALF * 1.14,
				of(isKerb ? (isDark ? pink : blend(pink, warm, 0.25)) : isDark ? blend(air, shine, 0.5) : shine),
			);
			bar(-HALF, HALF, of(isEven ? asphalt : blend(asphalt, deep, 0.1)));
			const mark = of(isDark ? blend(shine, air, 0.1) : shine);
			bar(-HALF * 0.95, -HALF * 0.915, mark);
			bar(HALF * 0.915, HALF * 0.95, mark);
			if (Math.floor(z / 6) % 2 === 0)
				for (const side of [-1, 1]) bar((side * HALF) / 3 - 0.09, (side * HALF) / 3 + 0.09, mark);
		}
	};
	/** Light on the ground or around a lamp, in the pattern of the few colors. */
	const gleam = (x: number, y: number, wide: number, high: number, color: string, much: number) => {
		if (wide < 2) return;
		pen.fillStyle = alpha(color, 0.4);
		for (let row = -Math.floor(high); row <= high; row++)
			for (let at = -Math.floor(wide); at <= wide; at++) {
				const far = (at / wide) ** 2 + (row / high) ** 2;
				if ((1 - far) * much > mesh(at + 256, row + 256))
					pen.fillRect(Math.round(x) + at, Math.round(y) + row, 1, 1);
			}
	};
	const car = (away: number, sideways: number, coat: number, isVan: boolean, lean = 0) => {
		const at = placeAt(here + away);
		const x = at.x + sideways * at.scale;
		const wide = 2.45 * at.scale;
		if (x + wide < 0 || x - wide > across || at.y - wide > down) return;
		if (isDark && wide > 5) gleam(x, at.y - wide * 0.05, wide * 0.72, wide * 0.18, blend(pink, warm, 0.3), 0.9);
		vehicle(pen, moment, { coat, isVan, lean }, { x, y: at.y, width: wide });
	};
	const beside = (thing: number, at: (typeof spots)[number]) => {
		const faint = 1 - eased(at.away / (AHEAD * PIECE), 0.75, 1);
		const put = (
			name: string,
			[wide, tall]: readonly [number, number],
			draw: (own: Pen) => void,
			meters: number,
			sideways: number,
		) => {
			const [x, width] = [at.x + sideways * at.scale, meters * at.scale];
			if (x + width < 0 || x - width > across || width < 1 || width > across * 1.3) return;
			sprite(pen, moment, name, [wide, tall], draw, { x, y: at.y + 1, width, opacity: faint });
		};
		const bend = bendAt(thing * PIECE, lead);
		for (const side of [-1, 1]) {
			const luck = random(seed + 3, wrapped(thing, 4096), side + 80);
			const isOuter = Math.abs(bend) > 0.62 && Math.sign(bend) === -side;
			if (isOuter && thing % 3 === 0)
				put(`board ${-side}`, BOARD, (own) => board(own, paint, -side), 3.4, side * (HALF + 3.4));
			else if (thing % 5 === (side > 0 ? 0 : 2) && luck < 0.45 + density * 0.8)
				put(
					`palm ${luck > 0.3 ? 0 : 1}`,
					PALM,
					(own) => palm(own, paint, luck > 0.3 ? 0 : 1),
					8.4,
					side * (HALF + 4.6 + luck * 2),
				);
			else if (thing % 13 === (side > 0 ? 4 : 9))
				put(`sign ${side}`, SIGN, (own) => sign(own, paint, side > 0 ? 0 : 1), 8.5, side * (HALF + 8));
			else if (luck < density * 0.75)
				put(
					`bush ${thing % 3}`,
					BUSH,
					(own) => bush(own, paint, thing % 3),
					3.6 + luck * 2,
					side * (HALF + 5 + luck * 26),
				);
			if (thing % 6 === 3) {
				put(`lamp ${side}`, LAMP, (own) => lamp(own, paint, -side), 3.4, side * (HALF + 2.4));
				if (isDark && at.away < 150)
					gleam(
						at.x + side * (HALF + 1.6) * at.scale,
						at.y - 8 * at.scale,
						1.5 * at.scale,
						1.1 * at.scale,
						warm,
						0.8 * faint,
					);
			}
		}
		// A new stage begins under a gate.
		if (thing % (STAGE / PIECE) === GATE && at.scale > 0.8) gate(at.x, at.y, at.scale);
	};
	const gate = (x: number, y: number, scale: number) => {
		const [half, high] = [HALF * 1.32 * scale, 7.4 * scale];
		const [left, top] = [Math.round(x - half), Math.round(y - high)];
		const wide = Math.round(half * 2);
		const tall = Math.max(2, Math.round(1.7 * scale));
		pen.fillStyle = blend(deep, shine, 0.3);
		for (const at of [left, left + wide - Math.max(1, Math.round(0.4 * scale))])
			pen.fillRect(at, top, Math.max(1, Math.round(0.4 * scale)), Math.round(high));
		pen.fillStyle = isDark ? pink : blend(pink, warm, 0.3);
		pen.fillRect(left, top, wide, tall);
		const box = Math.max(1, Math.round(tall / 5));
		for (let row = 0; row < 2; row++)
			for (let n = 0; n * box < wide; n++) {
				pen.fillStyle = (n + row) % 2 === 0 ? shine : deep;
				for (const from of [top, top + tall - box * 2])
					pen.fillRect(left + n * box, from + row * box, Math.min(box, wide - n * box), box);
			}
	};

	const lean = Math.max(-2, Math.min(2, Math.round(curve * 2.1)));
	let isMine = false;
	const sorted = (isPlayed ? [] : others).toSorted((one, other) => other.away - one.away);
	const upTo = (away: number) => {
		while (sorted[0] && sorted[0].away >= away) {
			const { away: at, side, kind } = sorted.shift()!;
			if (at > 1.8 && at < AHEAD * PIECE * 0.9) car(at, side * LANE, kind % 4, kind === 4);
		}
	};
	for (let n = AHEAD - 1; n >= 0; n--) {
		ground(n);
		const at = spots[n]!;
		upTo(at.away);
		if (!isMine && at.away <= CAR + PIECE) {
			// The nearest pieces lie under the car.
			for (let more = n - 1; more >= 0; more--) ground(more);
			beside(first + n, at);
			upTo(CAR);
			if (isDark) gleam(at.x, placeAt(here + CAR + 9).y, down * 0.3, down * 0.05, warm, 0.6);
			if (!isPlayed) car(CAR, aside, MINE, false, lean);
			isMine = true;
			for (let more = n - 1; more >= 0; more--) if (spots[more]!.away > 1.4) beside(first + more, spots[more]!);
			upTo(0);
			break;
		}
		beside(first + n, at);
	}

	if (isPlayed) return;
	const ink = isDark ? shine : deep;
	const speed = Math.round(214 + 13 * Math.sin(time * 0.31) - Math.abs(curve) * 22);
	const left = Math.ceil(60 - wrapped(here - GATE * PIECE, STAGE) / PACE);
	write(pen, `${speed} KM/H`, across - 37, down - 9, ink);
	write(
		pen,
		`TIME ${String(left).padStart(2, "0")}`,
		across - 33,
		down - 17,
		isDark ? blend(warm, shine, 0.3) : blend(deep, pink, 0.3),
	);
}
