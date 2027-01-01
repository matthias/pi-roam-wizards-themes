// The open sea: a swell that rolls in from the horizon, light on it, a boat that rides it, gulls, and now and then a
// whale. At night the moon and a lighthouse.

import { alpha } from "../../kit/tokens.ts";
import { drifting, shining, veil } from "./clouds.ts";
import { blend, disc, downward, eased, glow, type Moment, type Pen, random, shape, TURN, wrapped } from "./kit.ts";
import { type Color, colorOf, layer, layered, noiseOf, raster } from "./raster.ts";
import { paintWater, type Shine, swellAt } from "./water.ts";

const HORIZON = 0.4;
/** Where the sun or the moon stands, of the width. */
const sunOf = ({ width, height, seed, palette }: Moment) => ({
	x: width * (0.64 + random(seed, 3, 1) * 0.1),
	y: height * (palette.isDark ? 0.17 : 0.2),
});

/** Where something floats: its place on the water, and how that is lifted and tilted just now. */
function afloat({ width, height, time }: Moment, x: number, down: number, long: number) {
	const z = 1 / down;
	const at = (px: number) => swellAt(((px - width / 2) / height) * z, z, time);
	const [behind, ahead] = [at(x - long / 2), at(x + long / 2)];
	return {
		y: height * (HORIZON + down) - ((behind + ahead) / 2) * height * 0.022 * down * 2,
		tilt: (behind - ahead) * 0.16,
	};
}

function gull(pen: Pen, x: number, y: number, size: number, beat: number, color: string): void {
	const lift = Math.sin(beat) * 0.42;
	pen.strokeStyle = color;
	pen.lineWidth = Math.max(1.1, size * 0.13);
	pen.lineCap = "round";
	pen.beginPath();
	pen.moveTo(x - size, y - size * lift);
	pen.quadraticCurveTo(x - size * 0.5, y - size * (0.42 + lift * 0.7), x, y);
	pen.quadraticCurveTo(x + size * 0.5, y - size * (0.42 + lift * 0.7), x + size, y - size * lift);
	pen.stroke();
}

function boat(pen: Pen, { palette }: Moment, x: number, y: number, size: number, tilt: number, isLit: boolean): void {
	const { isDark, shine, warm, deep, inks } = palette;
	pen.save();
	pen.translate(x, y);
	pen.rotate(tilt);
	pen.scale(size, size);
	const cloth = isDark ? blend(inks[1], shine, 0.8) : shine;
	/** Lit from the right, with the light that shines through the cloth. */
	const across = (left: number, right: number, colors: readonly string[]) => {
		const gradient = pen.createLinearGradient(left, -0.9, right, -0.5);
		for (const [n, color] of colors.entries()) gradient.addColorStop(n / (colors.length - 1), color);
		return gradient;
	};
	const shade = isDark ? inks[0] : blend(inks[0], deep, 0.3);
	pen.fillStyle = deep;
	pen.fillRect(-0.012, -1.32, 0.026, 1.2);
	// The sails, full of wind.
	pen.fillStyle = across(0, 0.62, [
		blend(cloth, shade, 0.5),
		blend(cloth, shade, 0.16),
		cloth,
		blend(cloth, shade, 0.2),
	]);
	pen.beginPath();
	pen.moveTo(0.02, -1.28);
	pen.quadraticCurveTo(0.62, -0.72, 0.6, -0.24);
	pen.quadraticCurveTo(0.3, -0.18, 0.02, -0.24);
	pen.fill();
	pen.strokeStyle = alpha(shade, 0.35);
	pen.lineWidth = 0.012;
	for (const seam of [0.3, 0.55, 0.78]) {
		pen.beginPath();
		pen.moveTo(0.02, -1.28 + seam * 1.04);
		pen.quadraticCurveTo(0.3 * seam, -1.2 + seam * 1.04, 0.68 * seam ** 0.8, -1.26 + seam * 1.02);
		pen.stroke();
	}
	const red = isDark ? blend(warm, inks[0], 0.35) : warm;
	pen.fillStyle = across(-0.62, 0, [blend(red, shine, 0.12), red, blend(red, deep, 0.4)]);
	pen.beginPath();
	pen.moveTo(-0.03, -1.16);
	pen.quadraticCurveTo(-0.2, -0.6, -0.62, -0.2);
	pen.quadraticCurveTo(-0.3, -0.2, -0.03, -0.26);
	pen.fill();
	const hull = isDark ? blend(deep, shine, 0.3) : blend(shine, deep, 0.08);
	pen.fillStyle = downward(pen, -0.17, 0.17, [hull, blend(hull, shade, 0.3), blend(hull, deep, 0.75)]);
	pen.beginPath();
	pen.moveTo(-0.68, -0.15);
	pen.quadraticCurveTo(0, -0.07, 0.74, -0.17);
	pen.quadraticCurveTo(0.6, 0.14, 0.36, 0.17);
	pen.lineTo(-0.42, 0.17);
	pen.quadraticCurveTo(-0.62, 0.1, -0.68, -0.15);
	pen.fill();
	pen.strokeStyle = isDark ? blend(warm, deep, 0.2) : warm;
	pen.lineWidth = 0.03;
	pen.beginPath();
	pen.moveTo(-0.65, -0.08);
	pen.quadraticCurveTo(0, 0, 0.7, -0.1);
	pen.stroke();
	pen.fillStyle = warm;
	pen.beginPath();
	pen.moveTo(0.01, -1.42);
	pen.lineTo(-0.2, -1.36 + 0.02 * Math.sin(tilt * 40));
	pen.lineTo(0.01, -1.3);
	pen.fill();
	pen.restore();
	if (isDark && isLit) glow(pen, x - size * 0.5, y - size * 0.24, size * 0.5, warm, 0.8);
}

/** A back that rises, blows, and goes down with its tail last. */
function whale(pen: Pen, moment: Moment, x: number, y: number, size: number, way: number): void {
	const { palette, seed } = moment;
	const { shine, deep, inks, isDark } = palette;
	const body = isDark ? blend(deep, inks[1], 0.45) : blend(deep, inks[1], 0.15);
	const up = eased(way, 0, 0.18) * (1 - eased(way, 0.55, 0.72));
	const wet = downward(pen, y - size * 0.46, y, [
		blend(body, shine, isDark ? 0.3 : 0.5),
		body,
		blend(body, deep, 0.5),
	]);
	pen.fillStyle = wet;
	pen.beginPath();
	const [back, high] = [x + way * size * 1.4, size * 0.42 * up];
	pen.moveTo(back - size * 1.15, y);
	pen.quadraticCurveTo(back - size * 0.5, y - high * 0.9, back - size * 0.32, y - high);
	pen.lineTo(back - size * 0.36, y - high - size * 0.13 * up);
	pen.quadraticCurveTo(back - size * 0.2, y - high - size * 0.03 * up, back - size * 0.12, y - high * 1.04);
	pen.quadraticCurveTo(back + size * 0.75, y - high * 1.15, back + size, y);
	pen.fill();
	const breath = eased(way, 0.14, 0.2) * (1 - eased(way, 0.32, 0.46));
	if (breath > 0)
		for (let n = 0; n < 16; n++) {
			const age = wrapped(way * 9 + random(seed, n, 21), 1);
			glow(
				pen,
				back + size * (0.55 + (random(seed, n, 22) - 0.5) * age * 0.7),
				y - high - size * (0.1 + 0.95 * Math.sin(age * 2.2)),
				size * (0.06 + age * 0.13),
				shine,
				0.85 * breath * (1 - age * 0.7),
			);
		}
	const tail = eased(way, 0.62, 0.76) * (1 - eased(way, 0.82, 0.97));
	if (tail > 0) {
		const [stem, top] = [back - size * 0.1, y - size * 0.72 * tail];
		pen.fillStyle = body;
		pen.beginPath();
		pen.moveTo(stem - size * 0.13, y);
		pen.quadraticCurveTo(stem - size * 0.05, y - size * 0.3 * tail, stem - size * 0.04, top + size * 0.16);
		pen.quadraticCurveTo(stem - size * 0.4, top + size * 0.12, stem - size * 0.55, top - size * 0.1);
		pen.quadraticCurveTo(stem - size * 0.2, top - size * 0.1, stem, top + size * 0.05);
		pen.quadraticCurveTo(stem + size * 0.2, top - size * 0.1, stem + size * 0.55, top - size * 0.1);
		pen.quadraticCurveTo(stem + size * 0.4, top + size * 0.12, stem + size * 0.04, top + size * 0.16);
		pen.quadraticCurveTo(stem + size * 0.05, y - size * 0.3 * tail, stem + size * 0.13, y);
		pen.fill();
	}
}

/** Rocks on the horizon with a lighthouse, lit from the right. Gives where its lamp is. */
function lighthouse(pen: Pen, moment: Moment): { x: number; y: number } {
	const { width, height, seed, palette } = moment;
	const { isDark, shine, warm, deep, inks } = palette;
	const size = height * 0.13;
	const x = width * (0.3 + random(seed, 1, 31) * 0.08);
	const base = height * (HORIZON + 0.004);
	const [wide, tall] = [size * 5, size * 1.5];
	const far = isDark ? inks[0] : blend(inks[0], shine, 0.4);
	layer(
		pen,
		moment,
		"lighthouse",
		[wide, tall],
		function* (own, fine) {
			const noise = noiseOf(seed + 3);
			const [stone, lit, dark, grass, wet] = [
				blend(blend(deep, warm, isDark ? 0.06 : 0.16), far, 0.3),
				isDark ? blend(deep, inks[2], 0.5) : blend(blend(warm, shine, 0.6), far, 0.35),
				blend(deep, far, isDark ? 0.08 : 0.12),
				blend(inks[1], isDark ? deep : warm, isDark ? 0.5 : 0.35),
				blend(deep, inks[1], 0.2),
			].map(colorOf) as unknown as readonly [Color, Color, Color, Color, Color];
			yield* raster(own, wide, tall, fine, (across, down) => {
				const unit = across / 5;
				const topAt = (at: number) => {
					const middle = Math.exp(-(((at - 2.35) / 0.62) ** 2) * 1.3) * 0.29;
					const flat = eased(at, 1.75, 2.2) * (1 - eased(at, 2.75, 3)) * 0.03;
					const low = Math.exp(-(((at - 3.55) / 0.42) ** 2)) * 0.12 + Math.exp(-(((at - 1.1) / 0.4) ** 2)) * 0.09;
					return middle + flat + low + layered(noise, at * 3.2, 4, 5) * 0.09 - 0.05;
				};
				return (column, row, mix) => {
					const at = column / unit;
					const up = (down - row) / unit;
					const over = topAt(at) - up;
					if (over < 0) return 0;
					const crag = (px: number, py: number) => layered(noise, px * 5 + py * 2, py * 8 - px * 1.5, 5);
					const slope = (crag(at + 0.02, up) - crag(at, up + 0.02)) / 0.02;
					const lean = (topAt(at - 0.05) - topAt(at + 0.05)) * 3;
					const light = 0.42 - slope * 0.055 + lean * 0.6;
					mix.set(dark)
						.to(stone, eased(light, 0, 0.5))
						.to(lit, eased(light, 0.4, 1.1) * 0.85);
					mix.to(grass, (1 - eased(over, 0.01, 0.05)) * eased(up, 0.12, 0.2) * 0.8);
					mix.to(wet, (1 - eased(up, 0.01, 0.05)) * 0.8);
					return Math.min(1, over * unit);
				};
			});
			own.translate(size * 2.5, tall);
			own.scale(size, size);
			// Round: light on the side of the sun, dark on the other.
			const round = (left: number, right: number, color: string) => {
				const across = own.createLinearGradient(left, 0, right, 0);
				const shade = blend(color, isDark ? deep : blend(inks[0], deep, 0.6), isDark ? 0.55 : 0.5);
				across.addColorStop(0, shade);
				across.addColorStop(0.3, blend(shade, color, 0.45));
				across.addColorStop(0.75, color);
				across.addColorStop(1, blend(color, shade, 0.25));
				return across;
			};
			own.fillStyle = round(-0.1, 0.1, isDark ? blend(far, shine, 0.5) : shine);
			shape(own, [-0.1, -0.24, -0.065, -0.95, 0.065, -0.95, 0.1, -0.24]);
			own.fillStyle = round(-0.1, 0.1, isDark ? blend(warm, far, 0.55) : blend(warm, deep, 0.08));
			for (const up of [0.4, 0.62, 0.84]) {
				const half = (high: number) => 0.112 - high * 0.0493;
				shape(own, [-half(up), -up, -half(up + 0.1), -up - 0.1, half(up + 0.1), -up - 0.1, half(up), -up]);
			}
			own.fillStyle = round(-0.1, 0.1, blend(deep, far, 0.15));
			own.fillRect(-0.095, -0.985, 0.19, 0.035);
			own.fillStyle = isDark ? warm : blend(warm, shine, 0.4);
			own.fillRect(-0.045, -1.085, 0.09, 0.1);
			own.fillStyle = round(-0.075, 0.075, blend(deep, far, 0.1));
			shape(own, [-0.075, -1.085, 0, -1.19, 0.075, -1.085]);
			own.fillRect(-0.004, -1.24, 0.008, 0.06);
			// A house beside it.
			own.fillStyle = isDark ? blend(far, shine, 0.35) : blend(shine, far, 0.12);
			own.fillRect(0.14, -0.33, 0.24, 0.1);
			own.fillStyle = isDark ? blend(warm, deep, 0.6) : blend(warm, deep, 0.25);
			shape(own, [0.12, -0.33, 0.17, -0.41, 0.35, -0.41, 0.4, -0.33]);
			own.fillStyle = isDark ? warm : blend(deep, far, 0.3);
			own.fillRect(0.19, -0.305, 0.035, 0.04);
			own.fillRect(0.29, -0.305, 0.035, 0.04);
		},
		{ x: x - size * 2.5, y: base - tall },
	);
	return { x, y: base - size * 1.03 };
}

function beam(pen: Pen, { width, height, time, palette }: Moment, lamp: { x: number; y: number }): void {
	const turn = time * 0.42;
	for (const side of [0, Math.PI]) {
		// It turns round: long to the sides, short and wide towards us.
		const [across, towards] = [Math.cos(turn + side), Math.sin(turn + side)];
		const long = width * 0.75 * Math.abs(across) + height * 0.1;
		const spread = height * (0.03 + 0.1 * Math.max(0, towards));
		const [x, y] = [lamp.x + Math.sign(across) * long, lamp.y + height * 0.05 * towards];
		const light = pen.createLinearGradient(lamp.x, lamp.y, x, y);
		const strength = 0.12 + 0.5 * Math.abs(across);
		light.addColorStop(0, alpha(palette.warm, strength));
		light.addColorStop(0.35, alpha(palette.warm, strength * 0.4));
		light.addColorStop(1, alpha(palette.warm, 0));
		pen.fillStyle = light;
		shape(pen, [lamp.x, lamp.y - 1.5, x, y - spread, x, y + spread, lamp.x, lamp.y + 1.5]);
	}
	const flash = Math.max(0, Math.sin(turn), Math.sin(turn + Math.PI) * 1) ** 12;
	glow(pen, lamp.x, lamp.y, height * (0.035 + 0.06 * flash), palette.warm, 0.9);
}

export const plainSea = ({ palette: { ground, inks, shine, warm, deep, isDark } }: Moment): readonly string[] => {
	const [air, water, light] = inks;
	return isDark
		? [
				blend(ground, air, 0.45),
				air,
				blend(air, light, 0.5),
				blend(water, light, 0.2),
				water,
				blend(water, deep, 0.6),
			]
		: [
				air,
				blend(air, shine, 0.4),
				blend(shine, warm, 0.13),
				blend(water, shine, 0.4),
				water,
				blend(water, deep, 0.2),
			];
};

export function sea(pen: Pen, moment: Moment): void {
	const { width, height, time, density, seed, palette } = moment;
	const { shine, inks, isDark, ground, warm, deep } = palette;
	const [air, water, light] = inks;
	const horizon = height * HORIZON;
	const sun = sunOf(moment);
	const glare = isDark ? shine : blend(shine, warm, 0.1);
	const low = isDark ? blend(air, light, 0.5) : blend(shine, warm, 0.13);
	const middle = isDark ? air : blend(air, shine, 0.4);
	layer(pen, moment, "sky", [width, horizon + 2], function* (own, fine) {
		own.fillStyle = downward(
			own,
			0,
			horizon,
			isDark
				? [blend(ground, air, 0.45), blend(ground, air, 0.85), air, low]
				: [air, blend(air, shine, 0.14), middle, low],
		);
		own.fillRect(0, 0, width, horizon + 2);
		if (isDark)
			for (let n = 0; n < 170; n++) {
				own.fillStyle = alpha(shine, 0.2 + random(seed, n, 43) * 0.8);
				disc(
					own,
					random(seed, n, 41) * width,
					random(seed, n, 42) * horizon * 0.95,
					0.5 + random(seed, n, 44) ** 3 * 1.2,
				);
			}
		yield* veil(own, seed, width, horizon, fine, isDark ? shine : blend(shine, warm, 0.06), isDark ? 0.08 : 0.7);
		yield* shining(
			own,
			width,
			horizon + 2,
			{ ...sun, size: height * 0.034 },
			isDark
				? { core: shine, around: blend(air, shine, 0.35), much: 0.5 }
				: { core: shine, around: blend(shine, warm, 0.2), much: 1 },
		);
		own.fillStyle = shine;
		disc(own, sun.x, sun.y, height * (isDark ? 0.036 : 0.026));
		if (isDark) {
			own.fillStyle = alpha(air, 0.25);
			for (const [dx, dy, size] of [
				[-0.3, -0.2, 0.25],
				[0.25, 0.25, 0.32],
				[0.3, -0.4, 0.15],
			] as const)
				disc(own, sun.x + dx * height * 0.036, sun.y + dy * height * 0.036, size * height * 0.036);
		}
	});
	const clouds = isDark
		? { lit: blend(light, shine, 0.35), shade: blend(air, light, 0.25), sky: blend(air, light, 0.3), sun: 0.5 }
		: { lit: blend(shine, warm, 0.03), shade: blend(blend(air, deep, 0.14), shine, 0.3), sky: low, sun: 0.5 };
	const wide = Math.max(width * 0.24, 320);
	for (const [n, foot, size, pace, opacity] of [
		[0, 0.395, 0.62, 0.7, 0.75],
		[1, 0.36, 0.8, 1.1, 0.9],
		[2, 0.27, 1.1, 1.9, 1],
		[3, 0.17, 1.4, 2.8, 1],
	] as const)
		drifting(pen, moment, clouds, {
			n,
			foot: height * foot,
			wide: wide * size,
			pace,
			opacity: opacity * (isDark ? 0.55 : 1),
		});

	const place = (x: number, y: number) => ({ x: (x - width / 2) / height, up: HORIZON - y / height });
	const lamp = { x: width * (0.3 + random(seed, 1, 31) * 0.08), y: horizon - height * 0.13 };
	const lights: Shine[] = [{ ...place(sun.x, sun.y), color: colorOf(glare), much: isDark ? 0.85 : 1, wide: 0.75 }];
	if (isDark) lights.push({ ...place(lamp.x, lamp.y), color: colorOf(warm), much: 0.42, wide: 0.075 });
	paintWater(pen, width, height, horizon, {
		time,
		low: colorOf(isDark ? blend(low, air, 0.2) : blend(low, air, 0.55)),
		high: colorOf(isDark ? blend(air, water, 0.4) : blend(air, water, 0.45)),
		deep: colorOf(isDark ? blend(water, deep, 0.75) : blend(water, deep, 0.72)),
		body: colorOf(isDark ? water : blend(water, deep, 0.12)),
		crest: colorOf(isDark ? blend(water, light, 0.8) : light),
		foam: colorOf(isDark ? blend(light, shine, 0.5) : shine),
		rough: 0.7 + density * 0.6,
		lights,
	});
	// The air between us and the horizon.
	pen.fillStyle = downward(pen, horizon - 1, horizon + height * 0.07, [
		alpha(low, isDark ? 0.4 : 0.62),
		alpha(low, isDark ? 0.12 : 0.2),
		alpha(low, 0),
	]);
	pen.fillRect(0, horizon - 1, width, height * 0.07 + 1);
	lighthouse(pen, moment);
	if (isDark) beam(pen, moment, lamp);

	const every = 95;
	const turn = Math.floor((time + 62) / every);
	const dive = wrapped(time + 62, every) / 17;
	if (dive < 1) {
		const x = width * (0.2 + random(seed, turn, 62) * 0.55);
		const at = afloat(moment, x, 0.1 + random(seed, turn, 61) * 0.05, height * 0.1);
		whale(pen, moment, x, at.y, height * 0.075, dive);
	}
	const size = height * 0.092;
	const sailed = wrapped(width * 0.42 + time * 5, width + size * 6) - size * 3;
	const { y, tilt } = afloat(moment, sailed, 0.17, size * 1.3);
	// Its picture in the water, broken by the waves, then the foam behind it.
	pen.save();
	pen.globalAlpha = isDark ? 0.22 : 0.3;
	pen.translate(0, y * 2 + size * 0.3);
	pen.scale(1, -1);
	pen.beginPath();
	for (let strip = 0; strip < 15; strip++) {
		const from = y + size * 0.1 - strip * size * 0.095;
		const lost = random(seed, strip, 77) * 0.5 + 0.5 * Math.sin(time * 1.3 + strip * 1.9);
		pen.rect(
			sailed - size,
			from - size * 0.095,
			size * 2,
			size * 0.095 * (0.92 - 0.5 * eased(lost + strip / 22, 0, 1)),
		);
	}
	pen.clip();
	boat(pen, moment, sailed, y, size, -tilt, false);
	pen.restore();
	for (let foam = 0; foam < 60; foam++) {
		const age = wrapped(time * 0.09 + foam / 60, 1);
		const side = foam % 2 === 0 ? 1 : -1;
		pen.fillStyle = alpha(shine, (isDark ? 0.22 : 0.5) * (1 - age) ** 1.5 * (0.4 + random(seed, foam, 79) * 0.6));
		pen.beginPath();
		pen.ellipse(
			sailed - size * (0.55 + age * 3),
			y + size * (0.14 + side * age * 0.12 + (random(seed, foam, 78) - 0.5) * 0.07),
			size * (0.07 + random(seed, foam, 80) * 0.12),
			size * 0.012 * (1 + age),
			0,
			0,
			TURN,
		);
		pen.fill();
	}
	boat(pen, moment, sailed, y, size, tilt + 0.05, true);
	pen.fillStyle = alpha(shine, isDark ? 0.35 : 0.8);
	for (let foam = 0; foam < 9; foam++) {
		const at = foam / 8 - 0.5;
		pen.beginPath();
		pen.ellipse(
			sailed + at * size * 1.15,
			y + size * (0.15 + 0.012 * Math.sin(time * 2 + foam * 2.2)),
			size * 0.1,
			size * 0.018 * (0.6 + 0.4 * Math.sin(time * 1.6 + foam * 1.4)),
			0,
			0,
			TURN,
		);
		pen.fill();
	}
	for (let n = 0; n < 4; n++) {
		const bird = height * (0.009 + random(seed, n, 81) * 0.012);
		const way = width * 1.5;
		const flown = random(seed, n, 82) * 90 + time;
		gull(
			pen,
			wrapped(random(seed, n, 83) * way + time * (13 + n * 3), way) - width * 0.25,
			height * (0.16 + random(seed, n, 84) * 0.17 + 0.03 * Math.sin(flown * 0.23)),
			bird,
			// It beats its wings for a while, and glides for longer.
			Math.sin(flown * 0.4) > 0.25 ? flown * 5.5 : 0.6 + 0.15 * Math.sin(flown),
			isDark ? alpha(shine, 0.6) : blend(deep, air, 0.15),
		);
	}
}
