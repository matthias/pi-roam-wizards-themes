// New Year's Eve by a lake: rockets go up behind the village, light up the snow and shine in the water, and a few
// people watch from the near side.

import { alpha } from "../../kit/tokens.ts";
import { type Burst, drawBurst, drawRocket, flashOf, KINDS, lastsOf, sparkler } from "./fireworks.ts";
import {
	blend,
	disc,
	downward,
	eased,
	glow,
	type Moment,
	type Pen,
	random,
	shape,
	stamp,
	TURN,
	wrapped,
} from "./kit.ts";
import { drifts, fir, massif } from "./mountains.ts";
import { colorOf, layer, type Work } from "./raster.ts";

/** The picture is this many units high. */
const TALL = 750;
const SHORE = 556;
const BANK = 694;
/** Where the land's picture begins. */
const OVER = 130;
/** How high the picture of the mountains is. */
const RANGE = 480;
const RISES = 1.5;

function skyOf({ palette }: Moment): readonly [string, string, string] {
	const { isDark, inks, shine, warm, deep } = palette;
	const night = inks[2];
	return isDark
		? [blend(deep, night, 0.2), blend(deep, night, 0.75), blend(blend(night, inks[0], 0.3), warm, 0.1)]
		: [blend(night, deep, 0.12), blend(night, shine, 0.34), blend(blend(shine, inks[0], 0.24), warm, 0.2)];
}

export function plainNewYear(moment: Moment): readonly string[] {
	const [over, middle, low] = skyOf(moment);
	return [over, middle, low, blend(low, moment.palette.deep, 0.4)];
}

export function newYear(pen: Pen, moment: Moment): void {
	const unit = moment.height / TALL;
	const wide = moment.width / unit;
	pen.save();
	pen.scale(unit, unit);
	pen.translate(wide / 2, 0);
	draw(pen, moment, wide);
	pen.restore();
}

type Shot = { readonly burst: Burst; readonly age: number };

/** All rockets that are in the air at a time: each place sends one after the other. */
function shotsAt({ time, seed, density, palette }: Moment, wide: number): readonly Shot[] {
	const { isDark, inks, warm, shine } = palette;
	const colors = [
		inks[0],
		warm,
		inks[1],
		blend(inks[0], warm, 0.5),
		blend(inks[1], isDark ? shine : inks[2], 0.4),
	] as const;
	const shots: Shot[] = [];
	const places = Math.max(2, Math.round((2 + density * 6) * Math.sqrt(wide / 1200)));
	for (let place = 0; place < places; place++) {
		const every = 5.6 + random(seed, place, 1) * 3;
		const run = time / every + random(seed, place, 2);
		const nth = Math.floor(run);
		const own = (kind: number) => random(seed + place * 101, nth, kind);
		const kind = KINDS[Math.floor(own(3) ** 1.2 * KINDS.length)]!;
		const color = kind === "willow" || kind === "palm" ? warm : colors[Math.floor(own(4) * colors.length)]!;
		shots.push({
			age: (run - nth) * every - own(9) * 0.6 - RISES,
			burst: {
				// Side by side, so that they rarely hide each other.
				x: ((place + 0.15 + own(5) * 0.7) / places - 0.5) * wide,
				y: 105 + own(6) * 190,
				size: (92 + own(7) * 78) * (kind === "heart" ? 0.7 : 1),
				kind,
				color,
				other: colors[Math.floor(own(8) * colors.length)]!,
				seed: seed + place * 37 + nth * 7,
			},
		});
	}
	return shots;
}

function draw(pen: Pen, moment: Moment, wide: number): void {
	const { time, seed, palette, isPlayed = false } = moment;
	const { isDark, warm, shine } = palette;
	const left = -wide / 2;
	const [over, middle, low] = skyOf(moment);
	pen.fillStyle = downward(pen, 0, SHORE, [over, blend(over, middle, 0.6), middle, low]);
	pen.fillRect(left, 0, wide, SHORE);
	if (isDark)
		for (let n = 0; n < 130; n++) {
			const y = random(seed, n, 12) ** 1.3 * 430;
			const own = 0.35 + 0.65 * random(seed, n, 13);
			pen.fillStyle = alpha(shine, own * (1 - y / 520) * (0.8 + 0.2 * Math.sin(time * 0.8 + n * 2)));
			const large = own > 0.93 ? 2 : 1.2;
			pen.fillRect(left + random(seed, n, 11) * wide, y, large, large);
		}
	// While someone plays, the rockets are theirs.
	const shots = isPlayed ? [] : shotsAt(moment, wide);
	let light = 0;
	for (const { burst, age } of shots) {
		const flash = flashOf(burst, age);
		light += flash * 0.7;
		if (flash > 0) glow(pen, burst.x, burst.y, burst.size * 2.5, burst.color, flash * (isDark ? 0.26 : 0.22));
		smoke(pen, moment, burst, age);
	}
	for (const { burst, age } of shots) {
		const { x, seed: own } = burst;
		drawRocket(pen, { x: x + (random(own, 5) - 0.5) * 90, y: SHORE - 40 }, burst, 1 + age / RISES, warm);
		drawBurst(pen, burst, age, 1.7);
	}
	const size = [wide, TALL - OVER] as const;
	const at = { x: left, y: OVER };
	layer(pen, moment, "land", size, (own, fine) => land(own, fine, moment, wide, false), at);
	// The same land in the light of the rockets, laid over it as bright as they are.
	layer(pen, moment, "lit", size, (own, fine) => land(own, fine * 0.6, moment, wide, true), {
		...at,
		opacity: Math.min(1, light) * 0.6,
	});
	lake(pen, moment, wide, shots);
	chimneys(pen, moment, wide);
	stamp(pen, moment, "bank", [wide, TALL - BANK + 90], (own) => bank(own, moment, wide), { x: left, y: BANK - 90 });
	for (const { burst, age } of shots) {
		const flash = flashOf(burst, age);
		if (flash > 0) {
			pen.save();
			pen.beginPath();
			pen.moveTo(left, TALL);
			for (let x = 0; x <= wide + 12; x += 12) pen.lineTo(left + x, BANK - 90 + bankAt(seed, x));
			pen.lineTo(left + wide + 12, TALL);
			pen.clip();
			glow(pen, burst.x, BANK + 20, 300, burst.color, flash * 0.3);
			pen.restore();
		}
	}
	sparklers(pen, moment, wide);
}

/** What stays in the air, and drifts off. */
function smoke(pen: Pen, { palette }: Moment, { x, y, size, seed, kind }: Burst, age: number): void {
	const much = eased(age, 0.2, 1.2) * (1 - eased(age, 1.6, lastsOf(kind) + 0.8));
	if (much <= 0) return;
	for (let n = 0; n < 3; n++)
		glow(
			pen,
			x + (random(seed, n, 21) - 0.5) * size + age * 9,
			y + (random(seed, n, 22) - 0.4) * size * 0.8 + age * 4,
			size * (0.5 + age * 0.08),
			palette.isDark ? blend(palette.inks[2], palette.shine, 0.4) : palette.shine,
			much * 0.13,
		);
}

type House = {
	readonly x: number;
	readonly y: number;
	readonly wide: number;
	readonly high: number;
	readonly own: number;
};
/** Along the shore, more of them near the church. */
function housesOf(seed: number, wide: number): readonly House[] {
	const church = churchAt(wide);
	const houses: House[] = [];
	for (let row = 0; row < 2; row++)
		for (let n = 0; n * 47 < wide; n++) {
			const x = n * 47 + random(seed, n, 31 + row) * 26;
			const far = Math.abs(x - church);
			if (random(seed, n, 33 + row) > 1.15 - far / (row === 0 ? 300 : 420) || (far < 34 && row === 1)) continue;
			const size = row === 0 ? 0.74 : 1;
			houses.push({
				x,
				y: SHORE - OVER - (row === 0 ? 25 : 3) - random(seed, n, 35 + row) * 5,
				wide: (28 + random(seed, n, 37 + row) * 16) * size,
				high: (15 + random(seed, n, 39 + row) * 11) * size,
				own: seed + n * 5 + row,
			});
		}
	return houses;
}
const churchAt = (wide: number) => wide * 0.3;

/** Mountains, hills, trees and the village. From the upper left corner of its picture. */
function* land(pen: Pen, fine: number, moment: Moment, wide: number, isLit: boolean): Work {
	const { seed, palette } = moment;
	const { isDark, inks, shine, warm, deep } = palette;
	const [, middle, low] = skyOf(moment);
	const shore = SHORE - OVER;
	const white = isDark
		? blend(shine, isLit ? inks[0] : inks[2], isLit ? 0.14 : 0.22)
		: blend(shine, warm, isLit ? 0.14 : 0);
	/** Snow in the open, further off more like the sky. */
	const snowAt = (far: number) =>
		isDark
			? blend(blend(blend(deep, inks[2], 0.55), white, isLit ? 0.85 : 0.44), middle, far)
			: blend(blend(white, inks[2], isLit ? 0.03 : 0.12), low, far * 0.6);
	const shadeAt = (far: number) =>
		isDark
			? blend(blend(blend(deep, inks[2], 0.5), white, isLit ? 0.3 : 0.04), middle, far)
			: blend(blend(inks[2], shine, isLit ? 0.4 : 0.22), low, far * 0.6);
	pen.save();
	pen.translate(0, shore - RANGE * 0.7);
	yield* massif(pen, fine, {
		...moment,
		width: wide,
		height: RANGE,
		palette: {
			...palette,
			shine: white,
			inks: [
				blend(inks[2], deep, isDark ? 0.3 : 0),
				isDark ? blend(inks[2], shine, isLit ? 0.45 : 0.16) : blend(inks[2], deep, 0.35),
				isDark ? middle : low,
			],
		},
	});
	pen.restore();
	const hills = [0, 1].map(
		(row) => (x: number) =>
			shore -
			(row === 0 ? 40 : 12) -
			(Math.sin(x / (170 + row * 60) + seed + row * 2) * 0.5 + 0.5) * (row === 0 ? 34 : 16),
	);
	const church = churchAt(wide);
	// So high that the hills begin where the snow is seen from the side.
	const area = { ...moment, width: wide, height: 400 };
	const top = shore - 80 - area.height * 0.62;
	for (const [row, hill] of hills.entries()) {
		const far = row === 0 ? 0.3 : 0.08;
		pen.save();
		pen.translate(0, top);
		yield* drifts(pen, fine, area, row, (x) => hill(x) - top, far, colorOf(snowAt(far)), colorOf(shadeAt(far)));
		pen.restore();
		const needles = {
			dark: blend(isDark ? deep : blend(deep, inks[2], 0.1), middle, far * 0.8),
			body: blend(blend(deep, inks[2], isDark ? 0.4 : 0.3), middle, far * 0.8),
			snow: snowAt(far),
			dim: shadeAt(far),
		};
		const trees = Array.from({ length: Math.round(wide / 11) }, (_, n) => {
			const x = n * 11 + random(seed, n, 51 + row) * 12;
			return { n, x, y: hill(x) + 5 + random(seed, n, 53) * 12 };
		})
			.filter(({ x }) => {
				const wood = Math.sin(x / 90 + seed * 3 + row * 4) + Math.sin(x / 37 + seed) * 0.5;
				return wood > 0.15 && Math.abs(x - church) > 150 * row;
			})
			.toSorted((one, other) => one.y - other.y);
		for (const { n, x, y } of trees) {
			fir(pen, seed + n * 13, x, y, (row === 0 ? 22 : 38) * (0.65 + random(seed, n, 55) * 0.7), needles);
			yield;
		}
	}
	const colors = {
		wall: isDark
			? blend(blend(deep, inks[2], 0.5), warm, isLit ? 0.34 : 0.1)
			: blend(blend(shine, warm, 0.24), deep, 0.12),
		side: isDark ? blend(deep, inks[2], isLit ? 0.8 : 0.34) : blend(blend(shine, warm, 0.2), deep, 0.34),
		wood: blend(deep, warm, isDark ? 0.12 : 0.24),
		snow: snowAt(0),
		shade: shadeAt(0),
		lamp: isDark ? warm : blend(warm, shine, 0.12),
	};
	for (const house of housesOf(seed, wide)) drawHouse(pen, house, colors);
	drawChurch(pen, churchAt(wide), shore - 6, colors);
	// The snow on the shore, up to the water.
	pen.beginPath();
	pen.moveTo(-4, shore + 3);
	for (let x = 0; x <= wide + 14; x += 14)
		pen.lineTo(x, shore - 5 - 3 * Math.sin(x / 47 + seed) - random(seed, x, 57) * 1.6);
	pen.lineTo(wide + 14, shore + 3);
	pen.fillStyle = blend(colors.snow, colors.shade, 0.22);
	pen.fill();
	if (!isLit)
		for (const { x, y, high, wide: across } of housesOf(seed, wide))
			if (y > shore - 12) glow(pen, x, y - high * 0.3, across, warm, isDark ? 0.2 : 0.1);
}

type HouseColors = Readonly<Record<"wall" | "side" | "wood" | "snow" | "shade" | "lamp", string>>;

function drawHouse(pen: Pen, { x, y, wide, high, own }: House, colors: HouseColors): void {
	const roof = high * 0.85;
	const gable = wide * 0.44;
	const left = x - wide / 2;
	// Its front with the gable, and the long side beside it.
	pen.fillStyle = colors.wall;
	shape(pen, [
		left,
		y,
		left,
		y - high,
		left + gable / 2,
		y - high - roof * 0.82,
		left + gable,
		y - high,
		left + gable,
		y,
	]);
	pen.fillStyle = colors.side;
	pen.fillRect(left + gable, y - high, wide - gable, high);
	if (random(own, 1) > 0.5) {
		pen.fillStyle = colors.wood;
		shape(pen, [left, y - high * 0.86, left + gable / 2, y - high - roof * 0.78, left + gable, y - high * 0.86]);
	}
	pen.fillStyle = colors.wood;
	pen.fillRect(left + wide * 0.76, y - high - roof * 1.12, 3.4, roof * 0.7);
	pen.fillStyle = colors.snow;
	pen.fillRect(left + wide * 0.76 - 0.6, y - high - roof * 1.12 - 1.8, 4.6, 2.2);
	shape(pen, [
		left + gable / 2 - 0.6,
		y - high - roof,
		x + wide / 2 - 1,
		y - high - roof,
		x + wide / 2 + 3,
		y - high + 1.6,
		left + gable + 2,
		y - high + 1.6,
	]);
	pen.strokeStyle = colors.snow;
	pen.lineWidth = 2.6;
	pen.lineCap = "round";
	pen.beginPath();
	pen.moveTo(left - 2.4, y - high + 1.4);
	pen.lineTo(left + gable / 2, y - high - roof + 0.8);
	pen.lineTo(left + gable + 2, y - high + 1.4);
	pen.stroke();
	const pane = (atX: number, atY: number, n: number) => {
		// On this evening hardly anyone is asleep.
		pen.fillStyle = random(own, n, 2) > 0.2 ? colors.lamp : blend(colors.side, colors.wood, 0.5);
		pen.fillRect(atX, atY, 3, 3.8);
	};
	pane(left + gable * 0.2, y - high * 0.72, 1);
	pane(left + gable * 0.62, y - high * 0.72, 2);
	pane(left + gable / 2 - 1.5, y - high - roof * 0.3, 3);
	for (let n = 0; n < Math.floor((wide - gable) / 7); n++) pane(left + gable + 3 + n * 7, y - high * 0.68, 4 + n);
}

/** A white tower with an onion on top, and a clock that is about to strike. */
function drawChurch(pen: Pen, x: number, y: number, { wall, side, wood, snow, lamp }: HouseColors): void {
	pen.fillStyle = side;
	pen.fillRect(x + 9, y - 30, 44, 30);
	pen.fillStyle = snow;
	shape(pen, [x + 8, y - 52, x + 49, y - 52, x + 57, y - 28, x + 8, y - 28]);
	pen.fillStyle = lamp;
	for (const at of [18, 29, 40]) {
		pen.beginPath();
		pen.roundRect(x + at, y - 23, 4.6, 14, [2.3, 2.3, 0, 0]);
		pen.fill();
	}
	pen.fillStyle = wall;
	pen.fillRect(x - 11, y - 82, 15, 82);
	pen.fillStyle = side;
	pen.fillRect(x + 4, y - 82, 7, 82);
	pen.fillStyle = snow;
	pen.fillRect(x - 13, y - 84, 26, 3);
	pen.fillStyle = wood;
	pen.beginPath();
	pen.moveTo(x - 10, y - 84);
	pen.bezierCurveTo(x - 20, y - 98, x - 5, y - 103, x - 2.6, y - 112);
	pen.lineTo(x + 2.6, y - 112);
	pen.bezierCurveTo(x + 5, y - 103, x + 20, y - 98, x + 10, y - 84);
	pen.fill();
	pen.fillStyle = snow;
	pen.beginPath();
	pen.moveTo(x - 11, y - 91);
	pen.bezierCurveTo(x - 14, y - 99, x - 4, y - 103, x - 2, y - 112);
	pen.bezierCurveTo(x + 1, y - 104, x - 4, y - 99, x - 5, y - 93);
	pen.fill();
	pen.fillStyle = lamp;
	pen.fillRect(x - 0.7, y - 125, 1.4, 14);
	pen.fillRect(x - 3.6, y - 121.5, 7.2, 1.4);
	pen.fillRect(x - 6.4, y - 47, 3.6, 8);
	disc(pen, x - 3.5, y - 68, 6.2);
	pen.strokeStyle = wood;
	pen.lineWidth = 1.3;
	pen.beginPath();
	pen.moveTo(x - 4.6, y - 72);
	pen.lineTo(x - 3.5, y - 68);
	pen.lineTo(x - 3.9, y - 71);
	pen.stroke();
}

function chimneys(pen: Pen, { time, seed, palette }: Moment, wide: number): void {
	const color = palette.isDark ? blend(palette.inks[2], palette.shine, 0.5) : palette.shine;
	housesOf(seed, wide).forEach(({ x, y, wide: across, high, own }, n) => {
		if (n % 3 !== 0) return;
		for (let puff = 0; puff < 5; puff++) {
			const age = wrapped(time * 0.16 + puff / 5 + random(own, 6), 1);
			pen.fillStyle = alpha(color, 0.24 * (1 - age) * eased(age, 0, 0.15));
			disc(
				pen,
				x - wide / 2 + across * 0.3 + age * age * 26 + Math.sin(age * 7 + own) * 2,
				OVER + y - high * 1.95 - age * 40,
				2 + age * 7,
			);
		}
	});
}

/** The water keeps the sky, the windows, and every burst as a trembling column of light. */
function lake(pen: Pen, moment: Moment, wide: number, shots: readonly Shot[]): void {
	const { time, seed, palette } = moment;
	const { isDark, shine, warm, deep } = palette;
	const [over, middle, low] = skyOf(moment);
	const left = -wide / 2;
	const deepness = TALL - SHORE;
	pen.fillStyle = downward(pen, SHORE, TALL, [
		blend(blend(low, middle, 0.4), deep, isDark ? 0.45 : 0.2),
		blend(middle, deep, isDark ? 0.4 : 0.1),
		blend(over, deep, isDark ? 0.3 : 0.12),
	]);
	pen.fillRect(left, SHORE, wide, deepness);
	const column = (x: number, color: string, much: number, broad: number, long: number, own: number) => {
		for (let n = 0; n < long; n++) {
			const near = n / 40;
			const swell = Math.sin(time * (1.4 + random(own, n, 61)) + n * 2.1);
			if (swell < -0.45) continue;
			const across = broad * (0.35 + near) * (0.4 + random(own, n, 62) * 0.8);
			pen.fillStyle = alpha(color, much * (0.45 + swell * 0.4) * (1 - (n / long) * 0.7));
			pen.fillRect(
				x - across / 2 + (random(own, n, 63) - 0.5) * broad * 0.7 * (0.4 + near),
				SHORE + 3 + near * (BANK - SHORE + 16),
				across,
				1 + near * 1.8,
			);
		}
	};
	housesOf(seed, wide).forEach(({ x, wide: across, own }) => {
		column(left + x, warm, isDark ? 0.5 : 0.32, across * 0.55, 13, own);
	});
	column(left + churchAt(wide), warm, 0.5, 18, 24, seed);
	// The dark of the hills lies in it too.
	pen.fillStyle = downward(pen, SHORE, SHORE + 34, [alpha(deep, isDark ? 0.5 : 0.24), alpha(deep, 0)]);
	pen.fillRect(left, SHORE, wide, 34);
	for (const { burst, age } of shots) {
		const flash = flashOf(burst, age);
		if (flash <= 0) continue;
		glow(pen, burst.x, SHORE + 70, burst.size * 1.3, burst.color, flash * 0.22);
		column(burst.x, burst.color, flash * 0.85, burst.size * 0.95, 40, burst.seed);
	}
	for (let n = 0; n < 60; n++) {
		const near = random(seed, n, 65);
		const x = wrapped(random(seed, n, 66) * wide + time * (1 + near * 4), wide) + left;
		pen.fillStyle = alpha(n % 3 === 0 ? shine : deep, 0.14 + 0.1 * Math.sin(time + n));
		pen.fillRect(x, SHORE + 6 + near * (BANK - SHORE), (10 + near * 26) * (0.6 + random(seed, n, 67)), 0.8 + near);
	}
}

/** Who stands on the near side: how far from the middle of the group, how tall, and what they do. */
const PEOPLE = [
	{ x: -96, tall: 47, arm: "up" },
	{ x: -72, tall: 50, arm: "around" },
	{ x: -57, tall: 46, arm: "none" },
	{ x: -14, tall: 30, arm: "sparkler" },
	{ x: 16, tall: 49, arm: "sparkler" },
	{ x: 43, tall: 34, arm: "up" },
] as const;
const groupAt = (wide: number) => wide * 0.2;
const bankAt = (seed: number, x: number) => 82 + Math.sin(x / 210 + seed) * 9 + Math.sin(x / 73 + seed * 2) * 3;

function bank(pen: Pen, moment: Moment, wide: number): void {
	const { seed, palette } = moment;
	const { isDark, inks, shine, deep, warm } = palette;
	const [, middle] = skyOf(moment);
	const snow = isDark ? blend(blend(deep, inks[2], 0.6), shine, 0.4) : blend(shine, inks[2], 0.16);
	const shade = isDark ? blend(deep, inks[2], 0.5) : blend(inks[2], middle, 0.3);
	pen.beginPath();
	pen.moveTo(0, 200);
	for (let x = 0; x <= wide + 12; x += 12) pen.lineTo(x, bankAt(seed, x));
	pen.lineTo(wide + 12, 200);
	pen.fillStyle = downward(pen, 74, 146, [snow, blend(snow, shade, 0.7)]);
	pen.fill();
	// Steps in it, and what glitters.
	for (let n = 0; n < wide / 9; n++) {
		const x = random(seed, n, 71) * wide;
		pen.fillStyle = alpha(n % 4 === 0 ? shine : shade, 0.4);
		pen.fillRect(x, bankAt(seed, x) + 6 + random(seed, n, 72) * 40, n % 4 === 0 ? 1.4 : 5, 1.2);
	}
	const middleOf = wide / 2 + groupAt(wide);
	const dark = isDark ? blend(deep, inks[2], 0.14) : blend(deep, inks[2], 0.1);
	for (const { x, tall, arm } of PEOPLE)
		person(pen, middleOf + x, bankAt(seed, middleOf + x) + 5, tall, arm, dark, snow);
	// A bottle to start the next one from, and one to drink.
	const at = middleOf + 92;
	const y = bankAt(seed, at) + 5;
	pen.fillStyle = blend(dark, inks[1], 0.3);
	pen.beginPath();
	pen.roundRect(at - 3.4, y - 13, 6.8, 13, 2);
	pen.fill();
	pen.fillRect(at - 1.4, y - 20, 2.8, 8);
	pen.fillStyle = dark;
	pen.fillRect(at - 0.6, y - 40, 1.1, 24);
	pen.fillStyle = inks[0];
	pen.fillRect(at - 2.3, y - 47, 4.6, 13);
	pen.fillStyle = warm;
	shape(pen, [at - 3.4, y - 47, at, y - 54, at + 3.4, y - 47]);
}

function person(
	pen: Pen,
	x: number,
	y: number,
	tall: number,
	arm: (typeof PEOPLE)[number]["arm"],
	color: string,
	snow: string,
): void {
	const part = tall / 50;
	pen.save();
	pen.translate(x, y);
	pen.scale(part, part);
	pen.fillStyle = color;
	pen.strokeStyle = color;
	pen.lineCap = "round";
	pen.lineWidth = 4.6;
	pen.beginPath();
	pen.moveTo(-3.4, -16);
	pen.lineTo(-3.8, -1);
	pen.moveTo(3.4, -16);
	pen.lineTo(4, -1);
	pen.stroke();
	// A coat, a scarf, a hat with a bobble.
	pen.beginPath();
	pen.moveTo(-6, -36);
	pen.quadraticCurveTo(0, -40, 6, -36);
	pen.lineTo(8.4, -13);
	pen.quadraticCurveTo(0, -10.6, -8.4, -13);
	pen.fill();
	disc(pen, 0, -43, 5.4);
	pen.beginPath();
	pen.arc(0, -44.6, 5.8, Math.PI, TURN);
	pen.fill();
	disc(pen, 0, -51.4, 2);
	pen.lineWidth = 3.8;
	pen.beginPath();
	if (arm === "up" || arm === "sparkler") {
		pen.moveTo(6, -34);
		pen.lineTo(13, -43);
		pen.lineTo(16, -53);
	}
	if (arm === "up") {
		pen.moveTo(-6, -34);
		pen.lineTo(-13, -42);
		pen.lineTo(-15, -53);
	} else if (arm === "around") {
		pen.moveTo(6, -34);
		pen.lineTo(14, -30);
	}
	if (arm !== "up") {
		pen.moveTo(-6, -34);
		pen.lineTo(-9, -21);
	}
	pen.stroke();
	pen.strokeStyle = alpha(snow, 0.55);
	pen.lineWidth = 1.2;
	pen.beginPath();
	pen.moveTo(-5.4, -36.6);
	pen.quadraticCurveTo(0, -39.4, 5.4, -36.6);
	pen.stroke();
	pen.restore();
}

function sparklers(pen: Pen, { time, seed, palette }: Moment, wide: number): void {
	const { warm, shine, inks } = palette;
	const group = groupAt(wide);
	for (const { x, tall, arm } of PEOPLE) {
		if (arm !== "sparkler") continue;
		const part = tall / 50;
		const ground = BANK - 90 + bankAt(seed, wide / 2 + group + x) + 5;
		const [handX, handY] = [group + x + 16 * part, ground - 53 * part];
		const wave = Math.sin(time * 2.2 + x) * 0.35;
		const [tipX, tipY] = [handX + Math.sin(0.4 + wave) * 15, handY - Math.cos(0.4 + wave) * 15];
		pen.strokeStyle = blend(inks[2], shine, 0.4);
		pen.lineWidth = 1;
		pen.beginPath();
		pen.moveTo(handX, handY);
		pen.lineTo(tipX, tipY);
		pen.stroke();
		sparkler(pen, tipX, tipY, 13, seed + x, time, warm);
	}
}
