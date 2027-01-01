// Under water: light that falls in from above, rocks and coral, kelp that sways, fish that turn together, a jellyfish
// and bubbles. At night the small creatures glow.

import { alpha } from "../../kit/tokens.ts";
import { blend, disc, discs, downward, eased, glow, type Moment, type Pen, random, TURN, wrapped } from "./kit.ts";
import { type Color, colorOf, layer, layered, noiseOf, raster, softly, type Work } from "./raster.ts";
import { terrain } from "./terrain.ts";

/** The floor at x, 0 to 1 of the height: where things stand on it. */
const floorAt = (seed: number, at: number) =>
	0.885 + 0.025 * Math.sin(at * 4.2 + seed) + 0.012 * Math.sin(at * 11 + seed * 2);

const sourceOf = ({ width, seed }: Moment) => width * (0.38 + random(seed, 1, 1) * 0.2);

/** The colors rock and sand take on: lit from above, and more like the water the further off. */
function tonesOf({ palette }: Moment) {
	const { inks, shine, warm, deep, isDark } = palette;
	const [light, water, pink] = inks;
	return {
		far: isDark ? blend(water, light, 0.35) : blend(light, water, 0.5),
		rock: isDark ? blend(deep, water, 0.4) : blend(blend(deep, water, 0.45), warm, 0.08),
		dark: isDark ? deep : blend(deep, water, 0.12),
		lit: isDark ? blend(light, water, 0.3) : blend(blend(light, warm, 0.2), shine, 0.35),
		crust: isDark ? blend(water, pink, 0.45) : blend(pink, water, 0.35),
		sand: isDark ? blend(light, water, 0.45) : blend(blend(shine, warm, 0.2), light, 0.16),
		sandDark: isDark ? blend(deep, water, 0.45) : blend(blend(water, warm, 0.22), light, 0.25),
	};
}

export const plainReef = ({ palette: { inks, shine, deep, isDark } }: Moment): readonly string[] => {
	const [light, water] = inks;
	return isDark
		? [blend(light, shine, 0.06), blend(light, water, 0.55), blend(water, deep, 0.45)]
		: [blend(light, shine, 0.42), light, blend(water, light, 0.22)];
};

/** The water itself with the light in it, and walls of rock that fade into it, softer the further away. */
function* depths(pen: Pen, fine: number, moment: Moment): Work {
	const { width, height, seed, palette } = moment;
	const { inks, shine, isDark } = palette;
	const [light] = inks;
	const noise = noiseOf(seed);
	const source = sourceOf(moment) / height;
	const tones = tonesOf(moment);
	const [top, middle, low, bright] = [...plainReef(moment), isDark ? blend(light, shine, 0.5) : shine].map(
		colorOf,
	) as unknown as readonly [Color, Color, Color, Color];
	const walls = [0, 1, 2, 3].map((n) => {
		const near = n / 3;
		const fade = (color: string) => colorOf(blend(tones.far, color, isDark ? 0.3 + near * 0.6 : 0.14 + near * 0.52));
		return {
			n,
			near,
			rock: fade(tones.rock),
			dark: fade(tones.dark),
			lit: fade(tones.lit),
			crust: fade(tones.crust),
		};
	});
	yield* raster(pen, width, height, Math.min(0.8, 720 / width) * fine, (_across, down) => {
		/** Rock that stands up from the floor: steep, with towers and overhangs. */
		const inside = (n: number, x: number, y: number, steps: number) => {
			const often = 1.15 + n * 0.35;
			const bent = x + noise(x * 3 + n * 9, y * 3) * 0.06;
			const mass = noise(bent * often + n * 21.7, 3.1 + n) * 0.75 + noise(bent * often * 2.7 + n * 5, 8) * 0.28;
			// More of it to the sides, so that the middle stays open.
			const beside = eased(Math.abs(x - (0.5 * width) / height) / (width / height), 0.12, 0.5);
			const high = eased(mass, -0.25, 0.35) * (0.4 - n * 0.055) * (0.45 + beside * 0.95) + 0.05;
			const ledges = layered(noise, x * 9 + n * 3, y * 15, steps) * 0.055;
			return y - (0.93 + n * 0.012 - high) + ledges;
		};
		return (column, row, mix) => {
			const [x, y] = [column / down, row / down];
			const away = Math.hypot((x - source) * 0.8, y + 0.1);
			mix.set(top)
				.to(middle, eased(y, 0, 0.42))
				.to(low, eased(y, 0.3, 0.98));
			mix.to(bright, Math.exp(-away * 3.4) * (isDark ? 0.75 : 1.15));
			const cloudy = layered(noise, x * 1.7 + 60, y * 2.4, 3);
			mix.to(top, Math.max(0, cloudy) * 0.22);
			for (const { n, near, rock, dark, lit, crust } of walls) {
				const steps = 2 + n;
				const depth = inside(n, x, y, steps);
				const soft = 0.012 - near * 0.0095;
				if (depth < -soft) continue;
				const crag = (px: number, py: number) => layered(noise, px * 8 + n * 7, py * 11 + n * 3, steps + 1);
				const rise = (crag(x, y + 0.012) - crag(x, y)) / 0.012;
				const above = inside(n, x + (source - x) * 0.03, y - 0.05, 2);
				const light01 = 0.5 + rise * 0.035 - eased(above, 0, 0.09) * 0.4 + (1 - eased(depth, 0, 0.05)) * 0.35;
				const much = eased(depth, -soft, soft);
				const before = [mix.red, mix.green, mix.blue] as const;
				mix.set(dark)
					.to(rock, eased(light01, 0, 0.55))
					.to(lit, eased(light01, 0.45, 1.1) * 0.7);
				mix.to(crust, eased(noise(x * 14 + n, y * 14), 0.15, 0.6) * 0.35);
				// Mist at its foot.
				mix.to(low, eased(y, 0.62, 0.95) * (0.55 - near * 0.3));
				mix.to(before, 1 - much);
			}
			return 1;
		};
	});
}

/** Sand with ripples, and the light on it. */
function* sand(pen: Pen, fine: number, moment: Moment): Work {
	const { width, height, seed, palette } = moment;
	const noise = noiseOf(seed + 2);
	const tones = tonesOf(moment);
	const [lit, dark, far] = [tones.sand, tones.sandDark, tones.far].map(colorOf) as unknown as readonly [
		Color,
		Color,
		Color,
	];
	const grain = colorOf(palette.deep);
	yield* terrain(
		pen,
		{
			width,
			height,
			detail: Math.min(1, 900 / width) * fine,
			horizon: 0.79,
			near: 0.95,
			far: 9,
			eye: 0.3,
			sun: 0.9,
			haze: far,
		},
		(x, z) => {
			const bent = noise(x * 0.9, z * 0.9 + 5) * 1.4;
			const ripple = Math.abs(Math.sin(z * 15 + x * 2.6 + bent * 4 + noise(x * 3, z * 3) * 0.9)) ** 0.8;
			return noise(x * 0.55 + 4, z * 0.6) * 0.16 + ripple * 0.011 * (0.5 + eased(noise(x, z + 20), -0.3, 0.3));
		},
		(mix, { lit: light, open, x, z }) => {
			const fleck = noise(x * 90, z * 60);
			mix.set(dark).to(lit, eased(light + (open - 0.5) * 0.35 + fleck * 0.05, 0.55, 1.08));
			if (z < 3 && noise(x * 60 + 9, z * 45) > 0.8) mix.to(grain, 0.3);
		},
		(z) => 1 - Math.exp(-Math.max(0, z - 1.4) * 0.34),
	);
}

/** The bright net that waves above throw on the floor. Two of them that come and go look like one that moves. */
function* net(pen: Pen, fine: number, { width, height, seed, palette }: Moment, n: number): Work {
	const noise = noiseOf(seed + 40 + n);
	const bright = colorOf(palette.shine);
	yield* raster(pen, width, height * 0.22, Math.min(0.7, 900 / width) * fine, (across, down) => {
		return (column, row, mix) => {
			const under = (row + 1) / down;
			const away = 0.5 / (under + 0.16);
			const x = ((column / across - 0.5) * width * away) / height;
			const [u, v] = [x * 7, away * 6.5];
			const [bentU, bentV] = [u + noise(u * 0.8, v * 0.8 + 7) * 0.9, v + noise(u * 0.8 + 13, v * 0.8) * 0.9];
			const line = 1 - Math.abs(noise(bentU, bentV)) * 3.2;
			const other = 1 - Math.abs(noise(bentU * 1.7 + 31, bentV * 1.7)) * 3.6;
			mix.set(bright);
			const much = Math.max(0, line) ** 3 + Math.max(0, other) ** 3 * 0.5;
			return much * eased(under, 0.3, 0.75) * 0.8;
		};
	});
}

/** A boulder with crusts of color, lit from above. */
function* boulder(pen: Pen, fine: number, moment: Moment, n: number, wide: number, tall: number): Work {
	const noise = noiseOf(moment.seed + n * 3);
	const tones = tonesOf(moment);
	const { inks, warm } = moment.palette;
	const [dark, rock, lit, crust, moss] = [
		tones.dark,
		tones.rock,
		tones.lit,
		[tones.crust, blend(tones.rock, warm, 0.45)][n % 2]!,
		blend(tones.rock, inks[0], 0.35),
	].map(colorOf) as unknown as readonly [Color, Color, Color, Color, Color];
	yield* raster(pen, wide, tall, fine, (across, down) => (column, row, mix) => {
		const [x, y] = [(column / across) * 2 - 1, 1 - row / down];
		const edge =
			1 -
			x * x -
			(y * 1.08) ** 2 * (1 + 0.3 * x * noise(n, 1)) +
			layered(noise, x * 2.2 + n, y * 1.6, 4) * 0.5 -
			eased(Math.abs(x), 0.68, 1) * 0.7;
		if (edge < 0) return 0;
		const lump = (px: number, py: number) =>
			layered(noise, px * 2.8 + n * 5, py * 1.7, 6) * 0.42 +
			Math.sqrt(Math.max(0, 1 - px * px * 0.8 - py * py * 0.75));
		const slopeUp = (lump(x, y - 0.03) - lump(x, y + 0.03)) / 0.06;
		const slopeAside = (lump(x + 0.03, y) - lump(x - 0.03, y)) / 0.06;
		const light = 0.36 + slopeUp * 0.24 + slopeAside * 0.08 * (n % 2 === 0 ? 1 : -1) + y * 0.18;
		mix.set(dark)
			.to(rock, eased(light, 0, 0.5))
			.to(lit, eased(light, 0.42, 1.2) * 0.75);
		mix.to(
			crust,
			eased(layered(noise, x * 3 + 9, y * 3 + n, 4), 0.05, 0.5) * 0.55 * (0.3 + eased(light, 0, 0.7) * 0.7),
		);
		mix.to(moss, eased(layered(noise, x * 4 - 9, y * 4 + n, 4), 0.1, 0.5) * 0.45);
		mix.to(dark, (1 - eased(y, 0, 0.3)) * 0.6);
		return eased(edge, 0, 0.05) * eased(y + noise(x * 5, n) * 0.05, 0.01, 0.12);
	});
}

type Twig = {
	readonly x: number;
	readonly y: number;
	readonly toX: number;
	readonly toY: number;
	wide: number;
	level: number;
};

/** The branches of a coral, from the stem to the tips. */
function twigs(all: Twig[], seed: number, x: number, y: number, long: number, angle: number, level: number): void {
	const [toX, toY] = [x + Math.cos(angle) * long, y + Math.sin(angle) * long];
	all.push({ x, y, toX, toY, wide: long, level });
	if (level === 5) return;
	const arms = 2 + (random(seed, level, 11) > 0.6 ? 1 : 0);
	for (let arm = 0; arm < arms; arm++) {
		const turn = ((arm + 0.5) / arms - 0.5) * 1.2 + (random(seed + arm, level, 12) - 0.5) * 0.45;
		const next = angle + turn;
		// They grow towards the light.
		const up = next + (-Math.PI / 2 - next) * 0.16;
		twigs(all, seed * 3 + arm + 1, toX, toY, long * (0.68 + random(seed + arm, level, 13) * 0.18), up, level + 1);
	}
}

function* coral(pen: Pen, fine: number, moment: Moment, n: number, x: number, y: number, size: number): Work {
	const { seed, palette } = moment;
	const { inks, shine, warm, deep, isDark } = palette;
	const [light, water, pink] = inks;
	const far = isDark ? water : blend(light, water, 0.4);
	const color = blend([pink, warm, blend(pink, warm, 0.5), blend(pink, water, 0.4)][n % 4]!, far, isDark ? 0.12 : 0.1);
	const lit = blend(color, isDark ? blend(light, shine, 0.4) : shine, isDark ? 0.3 : 0.5);
	const dim = blend(color, isDark ? deep : blend(water, deep, 0.45), 0.6);
	const kind = Math.floor(random(seed, n, 21) * 4);
	if (kind === 0) {
		const all: Twig[] = [];
		for (const lean of [-0.42, 0.02, 0.4])
			twigs(all, seed + n + Math.round(lean * 9), x + lean * size * 0.2, y, size * 0.27, -Math.PI / 2 + lean, 0);
		pen.lineCap = "round";
		// The dark side first, then the branch, then the light along its upper edge.
		for (const [step, shift, much] of [
			[0, 0.02, 1.25],
			[1, 0, 1],
			[2, -0.014, 0.38],
		] as const)
			for (const { x: fromX, y: fromY, toX, toY, wide, level } of all) {
				const tip = level / 5;
				pen.strokeStyle = [dim, blend(blend(dim, color, 0.55), color, tip), blend(color, lit, 0.4 + tip * 0.6)][
					step
				]!;
				pen.lineWidth = Math.max(0.8, wide * 0.25 * much);
				pen.beginPath();
				pen.moveTo(fromX + shift * size, fromY + shift * size);
				pen.lineTo(toX + shift * size, toY + shift * size);
				pen.stroke();
			}
	} else if (kind === 1) {
		// A round one with furrows.
		const noise = noiseOf(seed + n * 5);
		const [bright, body, shade] = [lit, color, dim].map(colorOf) as unknown as readonly [Color, Color, Color];
		pen.save();
		pen.translate(x - size * 0.65, y - size * 0.58);
		yield* raster(pen, size * 1.3, size * 0.62, fine, (across, down) => (column, row, mix) => {
			const [px, py] = [(column / across) * 2 - 1, 1 - row / down];
			const round = 1 - px * px - py * py * 0.98 + noise(px * 2, py * 2) * 0.12;
			if (round <= 0) return 0;
			const out = Math.sqrt(round);
			const [u, v] = [px / (0.55 + out * 0.5), py / (0.55 + out * 0.5)];
			const bentU = u * 4.4 + noise(u * 3, v * 3) * 1.3;
			const furrow = Math.abs(noise(bentU, v * 4.4 + noise(u * 3 + 9, v * 3) * 1.3));
			const light = 0.18 + py * 0.75 + out * 0.12 - px * 0.12;
			mix.set(shade)
				.to(body, eased(light, 0, 0.62))
				.to(bright, eased(light, 0.45, 1.05) * 0.85);
			mix.to(shade, (1 - eased(furrow, 0.015, 0.15)) * 0.7);
			return eased(round, 0, 0.08);
		});
		pen.restore();
	} else if (kind === 2) {
		// Tubes, the ones behind first.
		const tubes = Array.from({ length: 7 }, (_, tube) => ({
			tall: size * (0.4 + random(seed + n, tube, 22) * 0.62),
			wide: size * (0.075 + random(seed + n, tube, 23) * 0.05),
			left: x + (tube - 3) * size * 0.14 + (random(seed + n, tube, 24) - 0.5) * size * 0.1,
			lean: (tube - 3) * size * 0.035,
		})).toSorted((one, other) => other.tall - one.tall);
		for (const { tall, wide, left, lean } of tubes) {
			const body = pen.createLinearGradient(left - wide, 0, left + wide, 0);
			for (const [at, tone] of [
				[0, blend(color, dim, 0.5)],
				[0.3, blend(color, lit, 0.55)],
				[0.6, color],
				[1, dim],
			] as const)
				body.addColorStop(at, tone);
			pen.fillStyle = body;
			pen.beginPath();
			pen.moveTo(left - wide * 0.7, y);
			pen.quadraticCurveTo(left - wide * 0.75, y - tall * 0.6, left + lean - wide, y - tall);
			pen.lineTo(left + lean + wide, y - tall);
			pen.quadraticCurveTo(left + wide * 0.75, y - tall * 0.6, left + wide * 0.7, y);
			pen.fill();
			pen.fillStyle = downward(pen, y - tall * 0.55, y, [alpha(dim, 0), alpha(dim, 0.85)]);
			pen.fill();
			pen.fillStyle = lit;
			pen.beginPath();
			pen.ellipse(left + lean, y - tall, wide * 1.06, wide * 0.42, 0, 0, TURN);
			pen.fill();
			pen.fillStyle = downward(pen, y - tall - wide * 0.3, y - tall + wide * 0.3, [
				blend(dim, deep, 0.5),
				blend(dim, color, 0.3),
			]);
			pen.beginPath();
			pen.ellipse(left + lean, y - tall + wide * 0.03, wide * 0.78, wide * 0.29, 0, 0, TURN);
			pen.fill();
		}
	} else {
		// A fan: a net of fine veins between ribs.
		const angleOf = (at: number) => -Math.PI / 2 + (at - 0.5) * 2.05 + (random(seed, n, 26) - 0.5) * 0.3;
		const longOf = (at: number) => size * (1.02 - Math.abs(at - 0.5) * 0.55 + 0.04 * Math.sin(at * 31 + n));
		pen.lineCap = "round";
		pen.fillStyle = alpha(blend(color, dim, 0.35), 0.42);
		pen.beginPath();
		pen.moveTo(x, y);
		for (let at = 0; at <= 30; at++) {
			const turn = angleOf(at / 30);
			pen.lineTo(x + Math.cos(turn) * longOf(at / 30), y + Math.sin(turn) * longOf(at / 30));
		}
		pen.fill();
		for (let rib = 0; rib <= 34; rib++) {
			const at = rib / 34;
			const [turn, long] = [angleOf(at), longOf(at) * (0.9 + random(seed + n, rib, 27) * 0.12)];
			const isMain = rib % 5 === 2;
			pen.strokeStyle = isMain ? blend(color, lit, 0.35) : blend(color, dim, 0.15);
			pen.lineWidth = size * (isMain ? 0.026 : 0.011);
			pen.beginPath();
			pen.moveTo(x, y);
			pen.quadraticCurveTo(
				x + Math.cos(turn) * long * 0.35 + (random(seed + n, rib, 28) - 0.5) * size * 0.06,
				y - long * 0.5,
				x + Math.cos(turn) * long,
				y + Math.sin(turn) * long,
			);
			pen.stroke();
		}
		pen.strokeStyle = alpha(blend(color, lit, 0.3), 0.6);
		pen.lineWidth = size * 0.007;
		for (let ring = 3; ring < 17; ring++) {
			pen.beginPath();
			for (let at = 0; at <= 40; at++) {
				const turn = angleOf(at / 40);
				const long = longOf(at / 40) * (ring / 17 + (random(seed + ring, at, 29) - 0.5) * 0.05);
				pen.lineTo(x + Math.cos(turn) * long, y + Math.sin(turn) * long);
			}
			pen.stroke();
		}
	}
}

function* floor(pen: Pen, fine: number, moment: Moment): Work {
	const { width, height, seed, density, palette } = moment;
	const { deep, isDark } = palette;
	yield* sand(pen, fine, moment);
	const shadow = (x: number, y: number, wide: number) => {
		pen.save();
		pen.translate(x, y);
		pen.scale(1, 0.16);
		glow(pen, 0, 0, wide, deep, isDark ? 0.95 : 0.6);
		pen.restore();
	};
	const count = Math.round((6 + density * 16) * Math.min(1.5, Math.max(0.6, width / 1200)));
	const groups = [0.1, 0.32, 0.72, 0.94].map((at, n) => at + (random(seed, n, 35) - 0.5) * 0.14);
	const rocks = groups.flatMap((at, group) =>
		[0, 1].map((one) => {
			const wide = height * (0.16 + random(seed, group * 2 + one, 39) * 0.2);
			const x = (at + (one - 0.5) * 0.07) * width;
			return { n: group * 2 + one, isRock: true, x, wide, y: height * (floorAt(seed, at) + 0.015 + one * 0.035) };
		}),
	);
	const corals = Array.from({ length: count }, (_, n) => {
		const at = groups[Math.floor(random(seed, n, 34) * 4)]! + (random(seed, n, 36) - 0.5) * 0.2;
		const y = height * (floorAt(seed, at) + 0.005 + random(seed, n, 38) * 0.075);
		return { n, isRock: false, x: at * width, wide: height * (0.055 + random(seed, n, 37) * 0.085), y };
	});
	for (const { n, isRock, x, wide, y } of [...rocks, ...corals].toSorted((one, other) => one.y - other.y)) {
		yield;
		shadow(x + wide * 0.05, y, wide * (isRock ? 0.75 : 0.85));
		if (isRock) {
			const tall = wide * (0.42 + random(seed, n, 40) * 0.22);
			pen.save();
			pen.translate(x - wide / 2, y - tall * 0.97);
			yield* boulder(pen, fine, moment, n, wide, tall);
			pen.restore();
		} else yield* coral(pen, fine, moment, n, x, y, wide);
	}
}

/** A stem of kelp with long wavy blades, that bends more the higher it gets. Light shines through the upper ones. */
function kelp(
	pen: Pen,
	{ time, width, height, palette, seed }: Moment,
	n: number,
	x: number,
	tall: number,
	near: number,
): void {
	const { inks, warm, deep, isDark } = palette;
	const [light, water] = inks;
	const far = isDark ? blend(water, deep, 0.25) : blend(light, water, 0.6);
	const leaf = blend(far, isDark ? blend(deep, light, 0.12) : blend(deep, warm, 0.1), 0.3 + near * 0.65);
	const lit = blend(leaf, isDark ? light : blend(warm, light, 0.5), isDark ? 0.4 : 0.42);
	const dim = blend(leaf, deep, isDark ? 0.45 : 0.3);
	const base = height * (floorAt(seed, x / width) + 0.02 + near * 0.05);
	const phase = random(seed, n, 41) * TURN;
	const steps = 15;
	const spine: (readonly [number, number])[] = [];
	for (let at = 0; at <= steps; at++) {
		const up = at / steps;
		const sway = Math.sin(time * 0.55 + phase - up * 2.4) * 0.75 + Math.sin(time * 0.31 + x * 0.004) * 0.6;
		spine.push([x + sway * tall * 0.1 * up ** 1.4, base - tall * up]);
	}
	pen.lineCap = "round";
	pen.strokeStyle = dim;
	pen.lineWidth = 1.4 + near * 2.2;
	pen.beginPath();
	for (const [at, y] of spine) pen.lineTo(at, y);
	pen.stroke();
	// The blades in the shade first, then the others over them.
	for (const pass of [0, 1, 2]) {
		pen.fillStyle = downward(pen, base - tall * 1.05, base, [
			[blend(dim, leaf, 0.4), leaf, lit][pass]!,
			[dim, blend(dim, leaf, 0.6), blend(leaf, lit, 0.3)][pass]!,
			dim,
		]);
		pen.beginPath();
		for (let at = pass + 1; at <= steps; at += 3) {
			const [px, py] = spine[at]!;
			for (const twin of [0, 1]) {
				const side = (at + twin) % 2 === 0 ? 1 : -1;
				const luck = random(seed + n, at * 2 + twin, 42);
				const long = tall * (0.15 + luck * 0.09) * (1.2 - (at / steps) * 0.45);
				const thick = long * (0.075 + luck * 0.03);
				// It streams with the water: up and to the side, with a wave that runs along it.
				const lift = 0.55 + luck * 0.5 + 0.16 * Math.sin(time * 0.7 + phase + at * 0.7);
				const wave = Math.sin(time * 1.1 + phase + at * 1.3 + twin) * 0.13;
				const [ax, ay] = [Math.cos(lift) * side, -Math.sin(lift)];
				const on = (share: number, aside: number): [number, number] => {
					const bend = Math.sin(share * 5 + time * 1.1 + at) * wave * long * share;
					return [
						px + ax * long * share - ay * (aside + bend),
						py + ay * long * share + ax * (aside + bend) + long * 0.32 * share * share,
					];
				};
				pen.moveTo(px, py);
				pen.quadraticCurveTo(...on(0.25, thick), ...on(0.5, thick * 0.8));
				pen.quadraticCurveTo(...on(0.8, thick * 0.7), ...on(1, 0));
				pen.quadraticCurveTo(...on(0.75, -thick * 0.9), ...on(0.45, -thick * 0.75));
				pen.quadraticCurveTo(...on(0.2, -thick), px, py);
			}
		}
		pen.fill();
	}
}

export type Paint = { readonly body: string; readonly fin: string; readonly mark: string };

function fins(pen: Pen, tail: number): void {
	pen.moveTo(-0.6, 0);
	pen.quadraticCurveTo(-0.95, -0.12 + tail * 0.4, -1.3, -0.46 + tail);
	pen.quadraticCurveTo(-1.12, tail, -1.3, 0.42 + tail);
	pen.quadraticCurveTo(-0.95, 0.12 + tail * 0.4, -0.6, 0);
	pen.moveTo(-0.35, -0.3);
	pen.quadraticCurveTo(0, -0.78, 0.35, -0.3);
}

function trunk(pen: Pen): void {
	pen.moveTo(1, 0.02);
	pen.quadraticCurveTo(0.3, -0.62, -0.75, -0.06);
	pen.lineTo(-0.75, 0.08);
	pen.quadraticCurveTo(0.3, 0.6, 1, 0.02);
}

/** A fish at 0, 0 that looks to the right and is 2 long. */
export function fish(pen: Pen, { body, fin, mark }: Paint, beat: number, isLarge: boolean): void {
	const tail = Math.sin(beat) * 0.28;
	pen.fillStyle = fin;
	pen.beginPath();
	fins(pen, tail);
	if (isLarge) {
		pen.moveTo(-0.32, 0.2);
		pen.quadraticCurveTo(-0.3, 0.6, -0.58, 0.52);
		pen.quadraticCurveTo(-0.52, 0.3, -0.55, 0.12);
	}
	pen.fill();
	pen.fillStyle = isLarge ? downward(pen, -0.34, 0.34, [blend(body, mark, 0.32), body, blend(body, fin, 0.65)]) : body;
	pen.beginPath();
	trunk(pen);
	pen.fill();
	if (!isLarge) return;
	pen.fillStyle = mark;
	for (const at of [0.42, -0.08]) {
		pen.beginPath();
		pen.moveTo(at, -0.29);
		pen.quadraticCurveTo(at + 0.13, 0, at, 0.29);
		pen.lineTo(at - 0.16, 0.27);
		pen.quadraticCurveTo(at - 0.03, 0, at - 0.16, -0.27);
		pen.fill();
	}
	// Round: darker below, over the stripes too.
	pen.fillStyle = downward(pen, -0.1, 0.34, [alpha(fin, 0), alpha(fin, 0.55)]);
	pen.beginPath();
	trunk(pen);
	pen.fill();
	pen.strokeStyle = alpha(fin, 0.8);
	pen.lineWidth = 0.035;
	pen.beginPath();
	pen.arc(0.4, 0, 0.27, -0.75, 0.75);
	pen.stroke();
	pen.fillStyle = mark;
	disc(pen, 0.7, -0.06, 0.085);
	pen.fillStyle = blend(fin, body, 0.35);
	pen.beginPath();
	pen.moveTo(0.18, 0.06);
	pen.quadraticCurveTo(-0.1, 0.42 + tail * 0.5, -0.24, 0.28 + tail * 0.5);
	pen.quadraticCurveTo(-0.12, 0.1, 0.18, 0.06);
	pen.fill();
}

/** Where a school is: a wide loop with small turns in it. */
function pathOf({ width, height, seed }: Moment, school: number, time: number): readonly [number, number] {
	const phase = random(seed, school, 51) * TURN;
	const pace = 0.1 + random(seed, school, 52) * 0.05;
	const way = time * pace + phase;
	return [
		width * (0.54 + 0.44 * Math.sin(way) + 0.07 * Math.sin(way * 3.1)),
		height * (0.27 + school * 0.13 + 0.12 * Math.sin(way * 1.7 + phase) + 0.035 * Math.sin(way * 4.3)),
	];
}

function school(pen: Pen, moment: Moment, n: number, count: number, size: number, paint: Paint): void {
	const { time, seed } = moment;
	const spread = size * (3.2 + Math.sqrt(count) * 1.5);
	const each = (draw: (beat: number) => void) => {
		for (let one = 0; one < count; one++) {
			const [ahead, side] = [(random(seed + n, one, 61) - 0.5) * 2, (random(seed + n, one, 62) - 0.5) * 2];
			// Those behind swim, and turn, where those ahead have been.
			const late = time - (ahead + 1) * 0.95;
			const [x, y] = pathOf(moment, n, late);
			const [nextX, nextY] = pathOf(moment, n, late + 0.4);
			const facing = Math.max(-1, Math.min(1, (nextX - x) / (moment.width * 0.006)));
			const own = random(seed + n, one, 63);
			pen.save();
			pen.translate(
				x + Math.sin(time * 0.6 + own * 9) * size * 0.5 - ahead * spread * 0.5 * facing,
				y + side * spread * 0.42 * (1 - Math.abs(ahead) * 0.4) + Math.sin(time * 0.9 + own * 20) * size * 0.4,
			);
			pen.rotate(Math.atan2(nextY - y, Math.abs(nextX - x) + moment.width * 0.006) * Math.sign(facing || 1) * 0.6);
			const scale = size * (0.8 + own * 0.4);
			pen.scale(scale * (Math.abs(facing) < 0.25 ? 0.25 * Math.sign(facing || 1) : facing), scale);
			draw(time * (5 + own * 2) + own * 20);
			pen.restore();
		}
	};
	if (size > 13) {
		each((beat) => fish(pen, paint, beat, true));
		return;
	}
	// Small ones have two colors: all fins at once, then all bodies.
	pen.beginPath();
	each((beat) => fins(pen, Math.sin(beat) * 0.28));
	pen.fillStyle = paint.fin;
	pen.fill();
	pen.beginPath();
	each(() => trunk(pen));
	pen.fillStyle = paint.body;
	pen.fill();
}

function jellyfish(pen: Pen, { width, height, time, seed, palette }: Moment): void {
	const { inks, shine, isDark } = palette;
	const [light, water, pink] = inks;
	const size = height * 0.058;
	const pulse = Math.sin(time * 1.1);
	const x = width * (0.8 + 0.08 * Math.sin(time * 0.05 + seed)) + size * 0.3 * Math.sin(time * 0.3);
	const y = height * (0.4 + 0.13 * Math.sin(time * 0.06 + seed * 2)) - pulse * size * 0.12;
	const [wide, tall] = [size * (1 + pulse * 0.13), size * (1 - pulse * 0.12)];
	const color = isDark ? blend(pink, shine, 0.3) : blend(pink, light, 0.12);
	const pale = blend(color, shine, 0.6);
	glow(pen, x, y, size * 3.4, color, isDark ? 0.5 : 0.28);
	pen.lineCap = "round";
	// Threads, finer the longer they are.
	for (let arm = 0; arm < 17; arm++) {
		const at = arm / 16 - 0.5;
		const long = size * (2.6 + random(seed, arm, 55) * 1.7);
		pen.strokeStyle = alpha(arm % 2 === 0 ? color : pale, 0.42);
		pen.lineWidth = size * 0.022;
		pen.beginPath();
		pen.moveTo(x + at * wide * 1.8, y + tall * 0.12);
		for (let step = 1; step <= 9; step++) {
			const down = step / 9;
			pen.lineTo(
				x + at * wide * (1.8 - down * 0.7) + Math.sin(time * 1.1 - down * 4.5 + arm * 0.6) * size * 0.26 * down,
				y + tall * 0.12 + long * down,
			);
		}
		pen.stroke();
	}
	// Frilled arms from its middle.
	for (let arm = 0; arm < 4; arm++) {
		const at = (arm - 1.5) * 0.3;
		pen.fillStyle = downward(pen, y, y + size * 2.3, [alpha(pale, 0.85), alpha(color, 0.6), alpha(color, 0)]);
		pen.beginPath();
		const steps = 16;
		for (let step = 0; step <= steps * 2; step++) {
			const isBack = step > steps;
			const down = (isBack ? steps * 2 - step : step) / steps;
			const frill =
				size * (0.13 + 0.05 * Math.sin(down * 26 + arm * 2 + time * 1.6 + (isBack ? 2 : 0))) * (1 - down * 0.7);
			pen.lineTo(
				x +
					at * wide * (1 - down * 0.3) +
					Math.sin(time * 1.1 - down * 4 + arm) * size * 0.2 * down +
					(isBack ? -frill : frill),
				y + size * 2.3 * down,
			);
		}
		pen.fill();
	}
	const dome = () => {
		pen.beginPath();
		pen.moveTo(x - wide, y + tall * 0.12);
		pen.bezierCurveTo(x - wide * 1.1, y - tall * 1.35, x + wide * 1.1, y - tall * 1.35, x + wide, y + tall * 0.12);
		for (let lobe = 0; lobe < 8; lobe++) {
			const right = x + wide * (1 - lobe * 0.25);
			pen.quadraticCurveTo(right - wide * 0.125, y + tall * 0.27, right - wide * 0.25, y + tall * 0.12);
		}
	};
	// Clear in the middle, denser along the edge.
	const bell = pen.createRadialGradient(x, y - tall * 0.2, size * 0.1, x, y - tall * 0.3, size * 1.12);
	bell.addColorStop(0, alpha(pale, 0.42));
	bell.addColorStop(0.55, alpha(color, 0.6));
	bell.addColorStop(0.86, alpha(blend(color, pink, 0.5), 0.88));
	bell.addColorStop(1, alpha(pale, 0.95));
	dome();
	pen.fillStyle = bell;
	pen.fill();
	pen.strokeStyle = alpha(pale, 0.34);
	pen.lineWidth = size * 0.022;
	for (let rib = -4; rib <= 4; rib++) {
		pen.beginPath();
		pen.moveTo(x + rib * wide * 0.03, y - tall * 0.86);
		pen.quadraticCurveTo(x + rib * wide * 0.27, y - tall * 0.6, x + rib * wide * 0.225, y + tall * 0.14);
		pen.stroke();
	}
	pen.fillStyle = alpha(isDark ? blend(pink, water, 0.2) : pink, 0.55);
	for (const [dx, dy] of [
		[-0.22, -0.36],
		[0.22, -0.36],
		[0, -0.24],
		[0, -0.48],
	] as const) {
		pen.beginPath();
		pen.ellipse(x + dx * wide, y + dy * tall, wide * 0.16, tall * 0.1, 0, 0, TURN);
		pen.fill();
	}
	glow(pen, x - wide * 0.2, y - tall * 0.66, size * 0.5, shine, isDark ? 0.5 : 0.9);
}

/** One bubble, to be drawn in all sizes. */
function* air(pen: Pen, fine: number, wide: number, { palette }: Moment): Work {
	const { shine, inks, isDark } = palette;
	const [bright, dim] = [colorOf(shine), colorOf(blend(inks[1], inks[0], 0.3))];
	yield* raster(pen, wide, wide, fine, (across) => (column, row, mix) => {
		const [x, y] = [((column + 0.5) / across) * 2.1 - 1.05, ((row + 0.5) / across) * 2.1 - 1.05];
		const away = Math.hypot(x, y);
		if (away > 1.03) return 0;
		const rim = eased(away, 0.55, 0.96) ** 2;
		mix.set(dim).to(bright, 0.35 + eased(-y, -0.4, 0.9) * 0.65);
		const glint = 1 - eased(Math.hypot((x + 0.32) * 1.1, y + 0.4), 0.12, 0.27);
		const below = (1 - eased(Math.abs(away - 0.74), 0.02, 0.12)) * eased(y * 0.8 + x * 0.6, 0.45, 0.7);
		mix.to(bright, glint + below * 0.7);
		const much = Math.max((isDark ? 0.08 : 0.12) + rim * (isDark ? 0.5 : 0.75), glint * 0.95, below * 0.6);
		return much * (1 - eased(away, 0.93, 1.03));
	});
}

/** Light between the waves above, as it stands in the water: soft at its sides, thinner the deeper. */
function* ray(pen: Pen, fine: number, seed: number, { palette }: Moment): Work {
	const noise = noiseOf(seed);
	const bright = colorOf(palette.shine);
	yield* raster(pen, 128, 256, fine, (across, down) => (column, row, mix) => {
		const y = row / down;
		const x = (column / across - 0.5) / (0.2 + y * 0.3);
		if (Math.abs(x) >= 1) return 0;
		const streaks = 0.55 + noise(x * 2.4, 3) * 0.7 + noise(x * 6.5, 9) * 0.35;
		mix.set(bright);
		return Math.max(0, streaks) * (1 - x * x) ** 2 * (1 - y) ** 1.5;
	});
}

export function reef(pen: Pen, moment: Moment): void {
	const { width, height, time, density, seed, palette } = moment;
	const { shine, inks, warm, deep, isDark } = palette;
	const [light, water, pink] = inks;
	const all = [width, height] as const;
	const source = sourceOf(moment);
	layer(pen, moment, "water", all, (own, fine) => depths(own, fine, moment));
	const rays = (from: number, much: number) =>
		softly(pen, moment, (onto) => {
			for (let n = from; n < 11; n += 2) {
				const at = n / 10 - 0.5;
				const lean = at * 0.95 + 0.05 * Math.sin(time * 0.11 + n * 2);
				const strength = eased(
					Math.sin(time * (0.17 + random(seed, n, 71) * 0.12) + random(seed, n, 72) * TURN),
					-0.75,
					1,
				);
				const [wide, long] = [height * (0.2 + random(seed, n, 73) * 0.22), height * 1.1];
				onto.save();
				onto.translate(source + at * width * 0.42, -height * 0.05);
				onto.rotate(-lean);
				layer(
					pen,
					moment,
					`ray ${n % 4}`,
					[128, 256],
					(own, fine) => ray(own, fine, seed + (n % 4), moment),
					{
						x: -wide,
						y: 0,
						width: wide * 2,
						height: long,
						opacity: strength * much * (isDark ? 0.3 : 0.75),
					},
					onto,
				);
				onto.restore();
			}
		});
	rays(0, 1);
	const kelps = Math.round((7 + density * 16) * Math.min(1.6, Math.max(0.5, width / 1200)));
	const plant = (n: number, near: number) => {
		// In two forests, one to each side, and a few between.
		const place = random(seed, n, 81);
		const at = n % 5 === 0 ? 0.3 + place * 0.4 : n % 2 === 0 ? place * 0.24 : 0.76 + place * 0.24;
		kelp(pen, moment, n, at * width, height * (0.26 + random(seed, n, 82) * 0.36) * (0.7 + near * 0.45), near);
	};
	const small = height * 0.0095;
	school(pen, moment, 0, 16 + Math.round(density * 34), small, {
		body: isDark ? blend(light, shine, 0.6) : blend(water, deep, 0.4),
		fin: isDark ? blend(light, shine, 0.3) : blend(water, deep, 0.2),
		mark: deep,
	});
	for (let n = 0; n < kelps; n += 2) plant(n, 0.15);
	layer(pen, moment, "floor", all, (own, fine) => floor(own, fine, moment));
	const shimmer = 0.5 + 0.5 * Math.sin(time * 0.9);
	for (const n of [0, 1])
		layer(
			pen,
			moment,
			`net ${n}`,
			[width * 1.1, height * 0.22],
			(own, fine) => net(own, fine, { ...moment, width: width * 1.1 }, n),
			{
				x: -width * 0.05 + Math.sin(time * 0.21 + n * 2) * width * 0.02,
				y: height * 0.79,
				opacity: (n === 0 ? shimmer : 1 - shimmer) ** 0.7 * (isDark ? 0.16 : 0.62),
			},
		);
	rays(1, 0.7);
	jellyfish(pen, moment);
	school(pen, moment, 1, 5 + Math.round(density * 6), height * 0.021, {
		body: warm,
		fin: blend(warm, pink, 0.55),
		mark: isDark ? blend(water, shine, 0.6) : shine,
	});
	school(pen, moment, 2, 10 + Math.round(density * 18), small * 1.25, {
		body: pink,
		fin: blend(pink, warm, 0.35),
		mark: shine,
	});
	for (let n = 1; n < kelps; n += 3) plant(n, 0.6 + 0.4 * random(seed, n, 83));
	// Specks that hang in the water.
	pen.fillStyle = shine;
	for (let faint = 0; faint < 4; faint++) {
		const alike: number[] = [];
		for (let n = faint; n < 50 + density * 60; n += 4) {
			const near = random(seed, n, 111) ** 3;
			alike.push(
				wrapped(random(seed, n, 113) * width + time * (1.5 + near * 5) + Math.sin(time * 0.2 + n) * 12, width),
				wrapped(random(seed, n, 114) * height + time * (0.8 + near * 3), height),
				0.6 + near * 1.8,
			);
		}
		pen.globalAlpha = (isDark ? 0.16 : 0.4) * (0.48 + 0.15 * faint);
		discs(pen, alike);
	}
	pen.globalAlpha = 1;
	const wide = 34;
	for (let n = 0; n < 26 + density * 40; n++) {
		const from = Math.floor(random(seed, n, 91) * 4);
		const rise = height * 0.95;
		const up = wrapped(random(seed, n, 92) * rise + time * (22 + random(seed, n, 93) * 22), rise);
		const radius = (1.3 + random(seed, n, 94) ** 2 * 6.5) * (0.65 + (up / rise) * 0.6);
		const x =
			width * (0.08 + random(seed, from, 95) * 0.84) +
			(random(seed, n, 96) - 0.5) * 46 +
			Math.sin(up * 0.03 + n) * 7;
		// The larger they are the flatter, and they wobble.
		const flat = 1 + radius * 0.014 * (1 + Math.sin(time * 3 + n));
		layer(pen, moment, "air", [wide, wide], (own, fine) => air(own, fine, wide, moment), {
			x: x - radius * flat,
			y: height * 0.92 - up - radius / flat,
			width: radius * 2 * flat,
			height: (radius * 2) / flat,
		});
	}
	if (!isDark) return;
	// What glows by itself, a little of it at a time.
	for (let n = 0; n < 34 + density * 40; n++) {
		const lit = Math.max(0, Math.sin(time * (0.35 + random(seed, n, 101) * 0.4) + random(seed, n, 102) * TURN));
		if (lit === 0) continue;
		const x = wrapped(random(seed, n, 103) * width + Math.sin(time * 0.12 + n) * 30, width);
		const y = height * (0.2 + random(seed, n, 104) * 0.75) + Math.cos(time * 0.17 + n * 2) * 16;
		const color = n % 3 === 0 ? pink : blend(light, shine, 0.75);
		glow(pen, x, y, 5 + random(seed, n, 105) * 9, color, lit);
		pen.fillStyle = alpha(shine, lit);
		disc(pen, x, y, 1.1);
	}
}
