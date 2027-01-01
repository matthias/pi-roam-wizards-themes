// A city over the water or along a street, in the light its place has at this hour: the sun and the moon stand where they
// do there, windows light up in the evening and go out late. The buildings some cities are known by are drawn after
// them (`landmarks.ts`), all others follow from how the city is built.

import { moonAt, sunAt } from "../city/heavens.ts";
import { CITIES, type City, hoursAhead, keyOf } from "../city/places.ts";
import { alpha } from "../../kit/tokens.ts";
import { awakeAt, type Light, type Site, siteOf } from "./city-parts.ts";
import { blend, disc, eased, glow, type Moment, type Pen, random, stamp, TURN, wrapped } from "./kit.ts";
import { LANDMARKS, type Landmark } from "./landmarks.ts";

export type Spot = {
	/** How the place looks. */
	readonly city: City;
	/** Where it lies: of the city, or nearby. */
	readonly latitude: number;
	readonly longitude: number;
	readonly zone: string;
};

const spotOf = (city: City): Spot => ({ city, latitude: city.latitude, longitude: city.longitude, zone: city.zone });
const VIENNA = spotOf(CITIES[0]!);
/** For a picture that is shown without a time. */
const SOME_EVENING = Date.UTC(2026, 5, 21, 18, 40);

/** The picture is this many units high. */
const TALL = 750;
const SHORE = 566;
const ROOM = 400;
const EDGE = 40;

/** The sky by the height of the sun: over the picture, in the middle, over the horizon. */
function skyAt(height: number, { palette }: Moment): readonly [string, string, string] {
	const { inks, warm, deep, shine } = palette;
	const [air, rose, night] = inks;
	const lamps = blend(night, blend(rose, warm, 0.4), 0.2);
	const stops: readonly (readonly [number, string, string, string])[] = [
		[-18, blend(night, deep, 0.78), blend(night, deep, 0.42), lamps],
		[-11, blend(night, deep, 0.62), blend(night, deep, 0.18), blend(lamps, rose, 0.14)],
		[-6, blend(night, deep, 0.25), blend(night, air, 0.34), blend(blend(night, rose, 0.52), air, 0.22)],
		[-2, blend(night, air, 0.3), blend(blend(air, night, 0.22), rose, 0.24), blend(rose, warm, 0.34)],
		[
			1.5,
			blend(air, night, 0.4),
			blend(blend(air, rose, 0.32), warm, 0.16),
			blend(blend(rose, warm, 0.62), shine, 0.12),
		],
		[7, blend(air, night, 0.24), blend(blend(air, shine, 0.24), warm, 0.18), blend(warm, shine, 0.42)],
		[18, blend(air, night, 0.17), blend(air, shine, 0.24), blend(blend(shine, air, 0.24), warm, 0.14)],
		[40, blend(air, night, 0.15), blend(air, shine, 0.2), blend(shine, air, 0.3)],
	];
	const next = Math.max(
		1,
		stops.findIndex(([at]) => at >= height),
	);
	const [one, other] = [stops[next - 1]!, stops[height > 40 ? stops.length - 1 : next]!];
	const share = height <= -18 ? 0 : height > 40 ? 1 : (height - one[0]) / (other[0] - one[0]);
	return [blend(one[1], other[1], share), blend(one[2], other[2], share), blend(one[3], other[3], share)];
}

/** Where something in the sky stands on the picture. One looks towards noon: to the south, and in the south to the north. */
function placeOf(
	way: number,
	height: number,
	isSouth: boolean,
	wide: number,
): { readonly x: number; readonly y: number } {
	const aside = wrapped(way - (isSouth ? 0 : 180) + 180, 360) - 180;
	return { x: Math.sin((aside / 2) * (Math.PI / 180)) * wide * 0.6, y: SHORE - 52 - height * 7.4 };
}

/** The sky of the hour, down to the street or the water. */
export function plainCity(moment: Moment): readonly string[] {
	const { spot = VIENNA, now = SOME_EVENING, palette } = moment;
	const [over, middle, low] = skyAt(sunAt(now, spot.latitude, spot.longitude).height, moment);
	return [over, blend(over, middle, 0.7), middle, low, blend(low, palette.deep, 0.5)];
}

export function city(pen: Pen, moment: Moment): void {
	const unit = moment.height / TALL;
	const wide = moment.width / unit;
	pen.save();
	pen.scale(unit, unit);
	pen.translate(wide / 2, 0);
	draw(pen, moment, wide);
	pen.restore();
}

function draw(pen: Pen, moment: Moment, wide: number): void {
	const { time, density, seed, palette, spot = VIENNA, now = SOME_EVENING } = moment;
	const { inks, warm, deep, shine } = palette;
	const place = spot.city;
	const isSouth = spot.latitude < 0;
	/** How much snow lies on mountains: by how far from the equator, and by the season. */
	const winter = Math.cos(((now / 86_400_000 - 10) / 365.2425) * TURN) * (isSouth ? -1 : 1);
	const snow = Math.round(Math.max(0, Math.min(1, (Math.abs(spot.latitude) - 30) / 26 + winter * 0.3)) * 10) / 10;
	const looks = seed + CITIES.indexOf(place) * 131;
	const sun = sunAt(now, spot.latitude, spot.longitude);
	const moon = moonAt(now, spot.latitude, spot.longitude);
	const hour = wrapped(now / 3_600_000 + hoursAhead(spot.zone, now), 24);
	// What is painted once is painted again when the light has changed by a step nobody sees.
	const height = Math.round(sun.height * 4) / 4;
	const sunny = placeOf(sun.way, sun.height, isSouth, wide);
	const moony = placeOf(moon.way, moon.height, isSouth, wide);
	const dark = eased(-sun.height, -3, 6);
	const light: Light = {
		height,
		day: eased(height, -7, 9),
		gold: eased(height, -3, 3) * (1 - eased(height, 5, 20)),
		lamps: eased(-height, -2, 5),
		awake: Math.round(awakeAt(hour) * eased(-height, -9, 3) * 50) / 50,
		from: Math.round(Math.max(-1, Math.min(1, (sunny.x / wide) * 2.6 || 0.1)) * 10) / 10,
		sky: skyAt(height, moment),
	};
	/** Stamps keep what they are painted for by these two. */
	const lit: Moment = {
		...moment,
		seed: CITIES.indexOf(place) * 1e6 + (height + 90) * 4000 + light.awake * 100,
		density: seed * 1000 + snow * 100 + light.from * 10 + density,
	};
	const left = -wide / 2;
	const sky = pen.createLinearGradient(0, 0, 0, SHORE - 30);
	const [over, middle, low] = skyAt(sun.height, moment);
	sky.addColorStop(0, over);
	sky.addColorStop(0.35, blend(over, middle, 0.62));
	sky.addColorStop(0.66, middle);
	sky.addColorStop(1, low);
	pen.fillStyle = sky;
	pen.fillRect(left, 0, wide, SHORE);

	const starry = eased(-sun.height, 5, 14);
	if (starry > 0)
		for (let n = 0; n < 110; n++) {
			const y = random(seed, n, 2) ** 1.4 * (SHORE - 170);
			const own = 0.4 + 0.6 * random(seed, n, 3);
			pen.fillStyle = alpha(shine, starry * own * (1 - y / SHORE) * (0.8 + 0.2 * Math.sin(time * 0.8 + n * 2)));
			const large = own > 0.93 ? 1.9 : 1.15;
			pen.fillRect((random(seed, n, 1) - 0.5) * wide, y, large, large);
		}
	if (sun.height > -9) {
		const glare = eased(sun.height, -9, 0);
		glow(
			pen,
			sunny.x,
			Math.min(sunny.y, SHORE - 20),
			430,
			blend(warm, shine, 0.2),
			0.42 * glare * (1 - eased(sun.height, 12, 45) * 0.6),
		);
		if (sun.height > -4) {
			glow(pen, sunny.x, sunny.y, 90, blend(warm, shine, 0.55), 0.85);
			pen.fillStyle = blend(warm, shine, 0.3 + eased(sun.height, 0, 14) * (palette.isDark ? 0.25 : 0.65));
			disc(pen, sunny.x, sunny.y, 19);
		}
	}
	if (moon.height > -4) drawMoon(pen, moment, moony, moon.age, isSouth, dark, middle);
	clouds(pen, moment, lit, light, wide);
	plane(pen, moment, wide, dark);

	const sway = Math.sin(time * 0.012);
	const across = wide + EDGE * 2;
	const layer = (name: string, near: number, tall: number, foot: number, paint: (own: Pen) => void) =>
		stamp(
			pen,
			lit,
			name,
			[across, tall],
			(own) => {
				own.translate(across / 2, tall);
				paint(own);
				own.translate(-across / 2, -tall);
			},
			{ x: left - EDGE + sway * near, y: foot - tall },
		);
	layer("behind", 3, 240, SHORE - 6, (own) => behind(siteOf(own, light, palette, looks, 0.72), place, wide, snow));
	const marks = LANDMARKS[keyOf(place)] ?? [];
	for (const row of [0, 1, 2] as const) {
		const near = 5 + row * 5;
		const foot = SHORE - 12 + row * 2;
		layer(`row ${row}`, near, ROOM, foot, (own) =>
			buildings(siteOf(own, light, palette, looks + row * 53, [0.5, 0.24, 0.04][row]!), place, row, wide, marks),
		);
		for (const mark of marks) {
			if (mark.row !== row || mark.turn === undefined) continue;
			pen.save();
			pen.translate(mark.at + sway * near, foot);
			mark.turn(siteOf(pen, light, palette, seed, 0.04), time);
			pen.restore();
		}
		// Between the rows lies a little mist, more of it in the morning and in the evening.
		const mist = pen.createLinearGradient(0, SHORE - 130, 0, SHORE);
		mist.addColorStop(0, alpha(low, 0));
		mist.addColorStop(1, alpha(low, (row === 2 ? 0 : 0.3) + light.gold * 0.12));
		pen.fillStyle = mist;
		pen.fillRect(left, SHORE - 130, wide, 130);
	}
	windowsThatChange(pen, moment, light, wide);
	layer("quay", 18, 60, SHORE, (own) => quay(siteOf(own, light, palette, seed, 0), wide));
	traffic(pen, moment, light, wide, hour);
	if (place.shore === "street") street(pen, moment, lit, light, wide, hour);
	else
		water(pen, moment, light, wide, {
			sunny,
			sun: sun.height,
			moony,
			moon: moon.height * Math.sin(moon.age * Math.PI),
		});
	// The light falls off towards the corners at night.
	const corner = pen.createLinearGradient(0, SHORE + 40, 0, TALL);
	corner.addColorStop(0, alpha(deep, 0));
	corner.addColorStop(1, alpha(blend(inks[2], deep, 0.5), 0.34));
	pen.fillStyle = corner;
	pen.fillRect(left, SHORE + 40, wide, TALL - SHORE - 40);
}

/** `age`: 0 new, 0.5 full. The lit side looks to the sun. */
function drawMoon(
	pen: Pen,
	{ palette }: Moment,
	{ x, y }: { readonly x: number; readonly y: number },
	age: number,
	isSouth: boolean,
	dark: number,
	sky: string,
): void {
	const { shine, warm } = palette;
	const radius = 16;
	const full = (1 - Math.cos(age * TURN)) / 2;
	if (full < 0.02) return;
	const color = blend(blend(shine, warm, 0.22), sky, 0.5 * (1 - dark));
	if (dark > 0) glow(pen, x, y, 130, color, 0.3 * dark * full);
	pen.save();
	pen.translate(x, y);
	pen.rotate(isSouth ? -0.35 : 0.35);
	if (age < 0.5 === isSouth) pen.scale(-1, 1);
	pen.fillStyle = color;
	pen.beginPath();
	pen.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2);
	const edge = Math.cos(age * TURN);
	pen.ellipse(0, 0, Math.abs(edge) * radius, radius, 0, Math.PI / 2, Math.PI * 1.5, edge > 0);
	pen.fill();
	// Its seas, where there is light.
	pen.clip();
	pen.fillStyle = alpha(blend(color, sky, 0.55), 0.4);
	for (const [seaX, seaY, wide] of [
		[4, -6, 4.6],
		[8, 1, 3.6],
		[-5, -4, 5.4],
		[-6, 5, 3.4],
		[2, 7, 2.2],
	] as const)
		disc(pen, seaX, seaY, wide);
	pen.restore();
}

const CLOUD = [340, 96] as const;
function clouds(pen: Pen, { time, seed, density, palette }: Moment, lit: Moment, light: Light, wide: number): void {
	const { shine, warm, inks } = palette;
	const [over, middle, low] = light.sky;
	const bright = blend(blend(middle, shine, 0.75), warm, light.gold * 0.5);
	const top = blend(blend(middle, inks[2], 0.25), bright, light.day);
	const under = blend(blend(over, middle, 0.5), blend(low, inks[1], light.gold * 0.4), 0.55);
	for (let n = 0; n < 3 + density * 6; n++) {
		const kind = n % 3;
		const size = 0.6 + random(seed, n, 60) * 0.9;
		const span = wide + CLOUD[0] * 2;
		const x = wrapped(random(seed, n, 61) * span + time * (1.1 + random(seed, n, 62) * 1.6), span) - span / 2;
		const y = 40 + random(seed, n, 63) * 250;
		stamp(
			pen,
			lit,
			`cloud ${kind}`,
			CLOUD,
			(own) => {
				for (const [part, color] of [
					[0, under],
					[1, top],
				] as const)
					for (let puff = 0; puff < 34; puff++) {
						const along = random(seed + kind, puff, 64) * 2 - 1;
						const high = (1 - along ** 2) * (0.35 + random(seed + kind, puff, 65) * 0.65);
						const radius = 13 + high * 22;
						own.save();
						own.translate(170 + along * 132, 66 - high * 26 - part * 6);
						own.scale(1.7, 0.72);
						glow(own, 0, 0, radius, color, 0.34);
						own.restore();
					}
			},
			{
				x: x - (CLOUD[0] * size) / 2,
				y,
				width: CLOUD[0] * size,
				height: CLOUD[1] * size,
				opacity: (0.3 + light.day * 0.45 + light.gold * 0.2) * (0.6 + random(seed, n, 66) * 0.4),
			},
		);
	}
}

/** Now and then one crosses, high up. */
function plane(pen: Pen, { time, palette }: Moment, wide: number, dark: number): void {
	const flown = wrapped(time + 30, 110) / 46;
	if (flown > 1) return;
	const [x, y] = [(flown - 0.5) * (wide + 200), 150 - flown * 70];
	const trail = pen.createLinearGradient(x - 170, 0, x, 0);
	trail.addColorStop(0, alpha(palette.shine, 0));
	trail.addColorStop(1, alpha(palette.shine, 0.5 * (1 - dark * 0.85)));
	pen.strokeStyle = trail;
	pen.lineWidth = 1.6;
	pen.beginPath();
	pen.moveTo(x - 170, y + 170 * (70 / (wide + 200)));
	pen.lineTo(x, y);
	pen.stroke();
	pen.fillStyle = blend(palette.shine, palette.inks[2], 0.3 + dark * 0.4);
	pen.fillRect(x, y - 1, 7, 1.6);
	pen.fillRect(x + 2, y - 2.6, 2, 5);
	if (dark > 0.4 && wrapped(time, 1.6) < 0.25) {
		pen.fillStyle = palette.inks[1];
		disc(pen, x + 3, y, 1.9);
	}
}

function behind(site: Site, { behind: what }: City, wide: number, snow: number): void {
	const { pen, seed, tone, palette, light } = site;
	const half = wide / 2 + EDGE;
	if (what === "plain") return;
	if (what === "mountains") {
		for (const [far, gap, tall] of [
			[0, 118, 212],
			[1, 92, 138],
		] as const)
			for (const odd of [0, 1])
				for (let n = -Math.ceil(half / gap) - 1; n <= half / gap + 1; n++) {
					if (Math.abs(n) % 2 !== odd) continue;
					const luck = (kind: number) => random(seed + far * 31, n + 500, kind);
					const high = tall * (0.55 + luck(1) * 0.45);
					peak(
						site,
						(n + (luck(2) - 0.5) * 0.7) * gap,
						high,
						high * (0.95 + luck(3) * 0.35),
						(far === 0 ? 0.62 : 0.4) * snow,
						luck,
					);
				}
	}
	for (const [far, tall] of what === "mountains"
		? ([[2, 50]] as const)
		: ([
				[0, 98],
				[1, 60],
			] as const)) {
		const ridge = (x: number) => {
			const at = x / 250 + seed + far * 7;
			return (
				tall *
				(0.52 +
					0.24 * Math.sin(at) +
					0.14 * Math.sin(at * 2.3 + 2) +
					0.03 * Math.sin(at * 9) +
					0.015 * Math.sin(at * 31))
			);
		};
		const slopes = pen.createLinearGradient(0, -tall, 0, 0);
		slopes.addColorStop(0, tone("leaf", 0.25));
		slopes.addColorStop(1, blend(tone("leaf", 0.7), light.sky[2], 0.25));
		pen.fillStyle = slopes;
		pen.beginPath();
		pen.moveTo(-half, 0);
		for (let x = -half; x <= half; x += 4) pen.lineTo(x, -ridge(x));
		pen.lineTo(half, 0);
		pen.fill();
		pen.fillStyle = alpha(palette.deep, 0.08);
		for (let n = 0; n < half / 3; n++) {
			const x = (random(seed + far, n, 7) - 0.5) * 2 * half;
			disc(pen, x, -ridge(x) * (0.2 + random(seed, n, 8) * 0.66), 3 + random(seed, n, 9) * 5);
		}
	}
}

/** A mountain with a lit and a shaded side that meet in a crooked ridge, and snow on `snow` of it from the top. */
function peak(site: Site, x: number, high: number, broad: number, snow: number, luck: (kind: number) => number): void {
	const { pen, tone, light, palette } = site;
	const STEPS = 12;
	/** The left outline, the ridge down the middle and the right outline, from the top. */
	const lines = [-1, 0, 1].map((side) =>
		Array.from({ length: STEPS + 1 }, (_, n) => {
			const down = n / STEPS;
			const crooked = (luck(20 + n + (side + 1) * 20) - 0.5) * broad * 0.13 * (n === 0 ? 0 : 1);
			const out = side === 0 ? (luck(4) - 0.4) * 0.5 : side * (0.86 + 0.14 * down);
			return [x + out * broad * down + crooked, -high * (1 - down)] as const;
		}),
	);
	const fill = (one: number, other: number, color: string | CanvasGradient, down: number, isTorn: boolean) => {
		pen.fillStyle = color;
		pen.beginPath();
		const last = Math.round(down * STEPS);
		for (let n = 0; n <= last; n++) pen.lineTo(...lines[one]![n]!);
		const [from, to] = [lines[one]![last]!, lines[other]![last]!];
		// The snow lies lower in the gullies.
		if (isTorn)
			for (let n = 1; n < 8; n++)
				pen.lineTo(
					from[0] + ((to[0] - from[0]) * n) / 8,
					from[1] + (n % 2 === 0 ? -1 : 1) * high * (0.03 + luck(80 + n + one * 9) * 0.09),
				);
		for (let n = last; n >= 0; n--) pen.lineTo(...lines[other]![n]!);
		pen.fill();
	};
	for (const side of [0, 1] as const) {
		const isLit = (side === 0) === light.from < 0;
		const shade = isLit ? 0.1 : 0.95;
		const rock = pen.createLinearGradient(0, -high, 0, 0);
		rock.addColorStop(0, tone("slate", shade));
		rock.addColorStop(0.75, blend(tone("slate", shade), tone("leaf", shade), 0.6));
		rock.addColorStop(1, light.sky[2]);
		fill(side, side + 1, rock, 1, false);
		const white = blend(
			tone("pale", isLit ? 0 : 0.8),
			isLit ? palette.shine : light.sky[0],
			(isLit ? 0.4 : 0.22) * light.day,
		);
		if (snow > 0.05) fill(side, side + 1, white, snow, true);
	}
}

const bump = (x: number, wide: number) => Math.exp(-((x / wide) ** 2));

/** One row of houses, from the middle to both sides; the known buildings have their room in it. */
function buildings(site: Site, place: City, row: 0 | 1 | 2, wide: number, marks: readonly Landmark[]): void {
	const mine = marks.filter((mark) => mark.row === row);
	const taken = (from: number, to: number) => mine.some(({ at, room }) => to > at - room && from < at + room);
	/** Nothing high stands before a known building. */
	const lowBefore = (x: number) => marks.some(({ at, room, row: its }) => its < row && Math.abs(x - at) < room + 20);
	for (const side of [1, -1])
		for (let n = 0, x = 0; x < wide / 2 + EDGE; n++) {
			const luck = (what: number) => random(site.seed + (side > 0 ? 0 : 7919), n, what);
			const isHigh = place.build === "high" || place.build === "towers";
			const broad = isHigh ? 24 + luck(1) * 26 : 26 + luck(1) * 34;
			const from = side > 0 ? x : -x - broad;
			x += broad + (luck(2) > 0.75 ? 3 + luck(3) * 8 : 0.5);
			if (taken(from, from + broad)) continue;
			house(site, place, row, from, broad, luck, lowBefore(from + broad / 2));
		}
	for (const mark of mine) {
		site.pen.save();
		site.pen.translate(mark.at, 0);
		mark.paint(site);
		site.pen.restore();
	}
}

function house(
	site: Site,
	{ name, country, build, size }: City,
	row: 0 | 1 | 2,
	x: number,
	wide: number,
	luck: (what: number) => number,
	isLow: boolean,
): void {
	const { box, form, spire, dome, windows, beacon, pen } = site;
	const middle = x + wide / 2;
	const central = bump(middle, 300 + size * 110);
	const kind = luck(5);
	const isSkyscraper =
		!isLow &&
		(build === "high" || build === "towers"
			? luck(4) < [0.95, 0.75, 0.3][row]!
			: size === 3 && row === 0 && luck(4) < 0.16 && (country === "GB" || !(`${name}, ${country}` in LANDMARKS)));
	if (isSkyscraper) {
		const most = build === "high" || build === "towers" ? 84 + size * 62 : 118;
		const tall = (0.34 + luck(6) * 0.66) * most * (0.42 + central * 0.72) * [1.12, 0.86, 0.55][row]! + 30;
		const material = kind < 0.45 ? "glass" : kind < 0.65 ? "steel" : kind < 0.85 ? "stone" : "brick";
		const columns = Math.max(3, Math.round(wide / 5));
		const floors = Math.round(tall / 6.5);
		if (build === "high" && kind > 0.55) {
			// In steps, as they were built a hundred years ago.
			const steps = [
				[1, 0.62],
				[0.74, 0.24],
				[0.46, 0.14],
			] as const;
			let foot = 0;
			for (const [broad, share] of steps) {
				const part = wide * broad;
				box(middle - part / 2, -foot, part, tall * share, material);
				windows(
					middle - part / 2 + 1,
					-foot,
					part - 2,
					tall * share - 2,
					Math.max(2, Math.round(columns * broad)),
					Math.max(1, Math.round(floors * share)),
					[0.46, 0.6],
				);
				foot += tall * share;
			}
			if (luck(8) > 0.4) {
				spire(middle - wide * 0.12, -foot, wide * 0.24, 14 + luck(9) * 24, "slate");
				beacon(middle, -foot - 14 - luck(9) * 24);
			}
			return;
		}
		box(x, 0, wide, tall, material);
		windows(x + 1.5, 0, wide - 3, tall - 3, columns, floors, kind < 0.45 ? [0.78, 0.62] : [0.5, 0.56]);
		const head = luck(8);
		if (head < 0.25) form([x, -tall, x + wide, -tall, x + wide, -tall - 14], material, 0.4);
		else if (head < 0.45) box(x + wide * 0.2, -tall, wide * 0.6, 7, "steel");
		else if (head < 0.6 && build === "towers") dome(x, -tall, wide, 12, material);
		else if (head > 0.82) {
			box(middle - 0.8, -tall, 1.6, 26, "steel");
			beacon(middle, -tall - 26);
		}
		if (build === "towers" && site.light.lamps > 0 && luck(9) > 0.6) {
			pen.fillStyle = alpha(
				blend(site.palette.inks[luck(10) > 0.5 ? 1 : 0], site.palette.shine, 0.2),
				site.light.lamps * 0.75,
			);
			pen.fillRect(luck(11) > 0.5 ? x + 1 : x + wide - 3, -tall + 4, 2, tall * 0.6);
		}
		return;
	}
	const floors = Math.max(2, Math.round((isLow ? 2 : 3) + luck(6) * 3 + (row === 0 ? 1.6 : row === 1 ? 0.6 : 0)));
	const tall = floors * 10.5 * (build === "flat" ? 0.86 : 1);
	const wall = kind < 0.42 ? "pale" : kind < 0.78 ? "stone" : "brick";
	const columns = Math.max(3, Math.round(wide / 7.5));
	const church = !isLow && row < 2 && luck(7) < (build === "south" ? 0.09 : 0.075);
	if (church && build !== "high" && build !== "towers") {
		if (build === "flat") {
			box(x, 0, wide, 26, "pale", 0.6);
			dome(x + 3, -26, wide - 6, wide * 0.42, luck(8) > 0.5 ? "copper" : "pale", 0.6);
			box(x + wide, 0, 5, 84, "pale", 0.7);
			box(x + wide - 2, -60, 9, 3, "stone", 0.8);
			spire(x + wide - 0.5, -84, 6, 17, "slate", 0.6);
			return;
		}
		box(x, 0, wide, 32, "pale", 0.5);
		form([x - 1, -32, x + 5, -50, x + wide - 5, -50, x + wide + 1, -32], "tile", 0.4);
		const tower = 13;
		const high = 62 + luck(8) * 24;
		box(x + 2, 0, tower, high, build === "south" ? "brick" : "pale", 0.7);
		site.arches(x + 3, -high + 17, tower - 2, 13, 2);
		if (build === "south") spire(x + 1, -high, tower + 2, 15, "tile", 0.5);
		else if (luck(9) > 0.5) {
			dome(x + 1, -high, tower + 2, 13, "copper", 0.6);
			spire(x + 5, -high - 11, 7, 17, "copper", 0.6);
		} else spire(x + 1, -high, tower + 2, 42, "slate", 0.5);
		return;
	}
	box(x, 0, wide, tall, wall);
	windows(x + 2, -3, wide - 4, tall - 6, columns, floors, [0.4, 0.56]);
	if (build === "flat" || build === "towers" || build === "high") {
		box(x - 0.8, -tall, wide + 1.6, 2.4, wall);
		if (luck(8) > 0.55) box(x + wide * luck(9) * 0.6, -tall - 2, wide * 0.26, 7, "stone");
		if (luck(10) > 0.8) dome(middle - 7, -tall - 2, 14, 9, "pale", 0.4);
		return;
	}
	box(x - 1, -tall, wide + 2, 1.8, "stone");
	const high = build === "south" ? 7 + luck(8) * 4 : 11 + luck(8) * 9;
	const cover = build === "south" || luck(9) < 0.6 ? "tile" : luck(9) < 0.9 ? "slate" : "copper";
	const inset = build === "south" ? wide * 0.16 : 5;
	form(
		[x - 1.5, -tall - 1.8, x + inset, -tall - high, x + wide - inset, -tall - high, x + wide + 1.5, -tall - 1.8],
		cover,
		0.42 - 0.2 * site.light.from,
	);
	if (build === "old" && high > 14)
		for (let n = 0; n < columns - 1; n += 2) {
			const at = x + 8 + (n * (wide - 14)) / Math.max(1, columns - 1);
			box(at, -tall - 3, 4.6, 6.4, "pale");
			windows(at + 0.6, -tall - 3.6, 3.4, 5, 1, 1, [0.8, 0.8]);
		}
	for (const at of [0.24, 0.7]) if (luck(11 + at) > 0.4) box(x + wide * at, -tall - high + 3, 3.4, 8, "brick");
}

/** Some go on or off while one looks. */
function windowsThatChange(pen: Pen, { time, seed, palette, density }: Moment, light: Light, wide: number): void {
	if (light.awake <= 0) return;
	for (let n = 0; n < 10 + density * 24; n++) {
		const span = 14 + random(seed, n, 81) * 30;
		const round = Math.floor(time / span + random(seed, n, 82));
		if (random(seed + n, round, 83) > light.awake) continue;
		const since = wrapped(time / span + random(seed, n, 82), 1) * span;
		pen.fillStyle = alpha(palette.warm, 0.8 * eased(Math.min(since, span - since), 0, 0.5));
		pen.fillRect((random(seed, n + 40, round) - 0.5) * wide, SHORE - 18 - random(seed, n + 80, round) * 26, 2.6, 3.8);
	}
}

const LAMP_GAP = 58;
function quay(site: Site, wide: number): void {
	const { pen, seed, tone, box, light, palette } = site;
	const half = wide / 2 + EDGE;
	for (let n = 0; n * 21 < half * 2; n++) {
		if (random(seed, n, 91) < 0.3) continue;
		const [x, size] = [-half + n * 21 + random(seed, n, 92) * 12, 6.5 + random(seed, n, 93) * 5];
		pen.fillStyle = tone("slate", 1);
		pen.fillRect(x - 0.8, -22, 1.6, 12);
		for (const [part, shade] of [
			[0, 0.95],
			[1, 0.5],
			[2, 0.12],
		] as const) {
			pen.fillStyle = tone("leaf", shade);
			for (let leaf = 0; leaf < 6; leaf++) {
				const way = random(seed + n, leaf, 94 + part) * TURN;
				const out = random(seed + n, leaf, 97 + part) * size * 0.62;
				disc(
					pen,
					x + Math.cos(way) * out + light.from * part * 1.6,
					-24 - size * 0.4 + Math.sin(way) * out * 0.8 - part * 1.4,
					size * (0.5 - part * 0.12),
				);
			}
		}
	}
	box(-half, 0, half * 2, 13, "stone", 0.4);
	pen.fillStyle = tone("slate", 0.6);
	pen.fillRect(-half, -13, half * 2, 3.4);
	pen.fillStyle = alpha(palette.deep, 0.3);
	pen.fillRect(-half, -3, half * 2, 3);
	for (let x = Math.ceil(-half / LAMP_GAP) * LAMP_GAP; x < half; x += LAMP_GAP) {
		pen.fillStyle = tone("slate", 0.9);
		pen.fillRect(x - 0.6, -32, 1.2, 22);
		if (light.lamps > 0) {
			glow(pen, x, -33, 26, palette.warm, 0.5 * light.lamps);
			glow(pen, x, -10, 24, palette.warm, 0.2 * light.lamps);
		}
		pen.fillStyle = blend(tone("pale", 0.2), blend(palette.warm, palette.shine, 0.4), light.lamps);
		disc(pen, x, -33, 2.1);
	}
}

/** How full the streets are, 0 to 1. */
const busyAt = (hour: number) =>
	0.12 +
	0.6 * bump(hour - 8.2, 2) +
	0.5 * bump(hour - 13, 4) +
	0.75 * bump(hour - 17.8, 2.6) +
	0.2 * bump(hour - 21.5, 2.5);

function traffic(pen: Pen, { time, seed, density, palette }: Moment, light: Light, wide: number, hour: number): void {
	const { inks, warm, deep, shine } = palette;
	const span = wide + 100;
	const site = siteOf(pen, light, palette, seed, 0);
	const count = 40 * (0.35 + density) * (wide / 1200);
	for (let n = 0; n < count; n++) {
		// Each has its own share of the day, so they come and go one by one.
		const isOut = eased(busyAt(hour) - random(seed, n, 101), -0.02, 0.02);
		if (isOut <= 0) continue;
		const way = n % 2 === 0 ? 1 : -1;
		const x = wrapped(random(seed, n, 102) * span + way * time * (15 + random(seed, n, 103) * 9), span) - span / 2;
		const y = SHORE - 12 - (way > 0 ? 0 : 1.4);
		pen.globalAlpha = isOut;
		pen.fillStyle = site.tone((["pale", "brick", "slate", "glass"] as const)[n % 4]!, 0.3);
		pen.fillRect(x - 5, y - 3.4, 10, 2.8);
		pen.fillRect(x - 3, y - 5.4, 6, 2.4);
		pen.fillStyle = deep;
		pen.fillRect(x - 3.6, y - 1, 1.8, 1.2);
		pen.fillRect(x + 1.8, y - 1, 1.8, 1.2);
		if (light.lamps > 0.1) {
			glow(pen, x + way * 7, y - 2, 8, warm, 0.7 * light.lamps);
			pen.fillStyle = blend(warm, shine, 0.6);
			pen.fillRect(x + way * 5 - 0.8, y - 2.8, 1.6, 1.4);
			pen.fillStyle = inks[1];
			pen.fillRect(x - way * 5 - 0.8, y - 2.8, 1.6, 1.4);
		}
		pen.globalAlpha = 1;
	}
	// A tram.
	const gone = wrapped(time + 12, 64) / 40;
	if (gone < 1 && (hour > 5 || hour < 0.7)) {
		const x = (gone - 0.5) * (wide + 260);
		for (const car of [0, 1, 2]) {
			site.box(x + car * 31 - 46, SHORE - 13, 29.5, 10, "brick", 0.6);
			site.box(x + car * 31 - 46, SHORE - 19, 29.5, 6.4, "pale", 0.5);
			pen.fillStyle = blend(site.tone("glass", 0.8), blend(warm, shine, 0.3), light.lamps);
			for (let n = 0; n < 5; n++) pen.fillRect(x + car * 31 - 44.5 + n * 5.6, SHORE - 23, 4.4, 5);
		}
	}
}

/** Seconds the picture in the water may be behind: it is a copy of the whole scene. */
const BEHIND = 0.35;
const MIRRORS = new WeakMap<object, { readonly picture: HTMLCanvasElement; at: number }>();
/** What stands over the shore, upside down below it, in `strips` that sway. */
function mirror(pen: Pen, moment: Moment, wide: number, strips: number, opacity: number, sway: number): void {
	if (typeof document === "undefined") return;
	const kept = MIRRORS.get(pen.canvas) ?? { picture: document.createElement("canvas"), at: Number.NaN };
	MIRRORS.set(pen.canvas, kept);
	const { picture } = kept;
	const deepness = TALL - SHORE;
	const [across, down] = [
		Math.ceil(pen.canvas.width * 0.5),
		Math.ceil((pen.canvas.height * deepness * 1.5) / TALL / 2),
	];
	const since = Math.abs(moment.time - kept.at);
	const isNew = picture.width !== across || picture.height !== down;
	if (isNew) {
		picture.width = across;
		picture.height = down;
	}
	// The same moment again: something else about it has changed.
	if (isNew || !(since > 0 && since < BEHIND)) {
		kept.at = moment.time;
		const own = picture.getContext("2d", { alpha: false })!;
		const scale = pen.canvas.height / TALL;
		own.drawImage(
			pen.canvas,
			0,
			(SHORE - deepness * 1.5) * scale,
			pen.canvas.width,
			deepness * 1.5 * scale,
			0,
			0,
			across,
			down,
		);
	}
	let from = 0;
	for (let n = 0; n < strips; n++) {
		const to = ((n + 1) / strips) ** 1.35;
		const near = n / strips;
		const aside =
			(Math.sin(n * 1.7 + moment.time * 1.3) + Math.sin(n * 0.6 - moment.time * 0.9)) * sway * (0.4 + near * 2.4);
		pen.globalAlpha = opacity * (1 - near * 0.45);
		// Each strip the right way up, taken from as far above the shore as it lies below it.
		pen.drawImage(
			picture,
			0,
			Math.max(0, down * (1 - to)),
			across,
			Math.max(1, down * (to - from)),
			-wide / 2 + aside - 8,
			SHORE + from * deepness,
			wide + 16,
			(to - from) * deepness + 0.7,
		);
		from = to;
	}
	pen.globalAlpha = 1;
}

type Heavens = {
	readonly sunny: { readonly x: number };
	readonly sun: number;
	readonly moony: { readonly x: number };
	readonly moon: number;
};

function water(pen: Pen, moment: Moment, light: Light, wide: number, { sunny, sun, moony, moon }: Heavens): void {
	const { time, seed, palette, density } = moment;
	const { inks, warm, deep, shine } = palette;
	const [over, middle, low] = light.sky;
	const ground = pen.createLinearGradient(0, SHORE, 0, TALL);
	ground.addColorStop(0, blend(blend(low, middle, 0.5), deep, 0.22));
	ground.addColorStop(1, blend(blend(over, inks[2], 0.35), deep, 0.34));
	pen.fillStyle = ground;
	pen.fillRect(-wide / 2, SHORE, wide, TALL - SHORE);
	mirror(pen, moment, wide, 46, 0.62, 1.5);
	pen.fillStyle = alpha(deep, 0.3);
	pen.fillRect(-wide / 2, SHORE, wide, 2.4);
	// Short waves, wider the nearer they are.
	for (let n = 0; n < 90 + density * 160; n++) {
		const near = random(seed, n, 111) ** 0.8;
		const y = SHORE + 5 + near * (TALL - SHORE - 6);
		const long = (8 + random(seed, n, 112) * 26) * (0.4 + near * 1.6);
		const x = wrapped(random(seed, n, 113) * (wide + 80) + time * (1 + near * 5), wide + 80) - wide / 2 - 40;
		const swell = 0.5 + 0.5 * Math.sin(time * (0.7 + random(seed, n, 114)) + n);
		pen.fillStyle =
			n % 3 === 0
				? alpha(blend(low, shine, 0.4 * light.day), 0.3 * swell)
				: alpha(blend(over, deep, 0.45), 0.24 * swell);
		pen.fillRect(x, y, long, 0.7 + near * 1.3);
	}
	for (const [x, much, color, spread] of [
		[sunny.x, eased(sun, -3, 2) * (1 - eased(sun, 14, 44) * 0.75), blend(warm, shine, 0.35), 1],
		[moony.x, eased(moon, 0, 8) * light.lamps * 0.8, blend(shine, warm, 0.2), 0.6],
	] as const) {
		if (much <= 0) continue;
		for (let n = 0; n < 64; n++) {
			const near = n / 64;
			const swell = Math.sin(time * (1.1 + random(seed, n, 116)) + n * 2.4);
			if (swell < -0.2) continue;
			const long = (6 + near * 46) * (0.4 + random(seed, n, 117)) * spread;
			pen.fillStyle = alpha(color, much * (0.3 + swell * 0.45) * (1 - near * 0.35));
			pen.fillRect(
				x + (random(seed, n, 118) - 0.5) * (20 + near * 96) * spread - long / 2,
				SHORE + 3 + near * (TALL - SHORE - 6),
				long,
				0.9 + near * 1.7,
			);
		}
	}
	boat(pen, moment, light, wide);
}

/** A ferry on its way, and back. */
function boat(pen: Pen, { time, seed, palette }: Moment, light: Light, wide: number): void {
	const span = wide + 320;
	const run = wrapped(time * 7 + random(seed, 1, 120) * span * 2, span * 2);
	const way = run < span ? 1 : -1;
	const x = (run < span ? run : span * 2 - run) - span / 2;
	const y = SHORE + 58 + Math.sin(time * 0.7) * 0.7;
	const site = siteOf(pen, light, palette, seed, 0);
	pen.save();
	pen.translate(x, y);
	pen.scale(way, 1);
	pen.fillStyle = alpha(palette.shine, 0.22 + light.day * 0.2);
	for (let n = 0; n < 7; n++) pen.fillRect(-58 - n * 13, 5 + n * 1.3, 17 - n, 1.1);
	pen.fillStyle = alpha(palette.deep, 0.3);
	pen.fillRect(-50, 6, 104, 5);
	site.form([-50, -7, 56, -7, 44, 6, -46, 6], "pale", 0.3);
	site.form([-49, 0, 50, 0, 44, 6, -46, 6], "brick", 0.45);
	site.box(-42, -7, 72, 9, "pale");
	site.box(-34, -16, 44, 7, "pale");
	pen.fillStyle = blend(site.tone("glass", 0.9), blend(palette.warm, palette.shine, 0.25), light.lamps);
	for (let n = 0; n < 11; n++) pen.fillRect(-40 + n * 6.2, -14, 4.4, 4);
	for (let n = 0; n < 6; n++) pen.fillRect(-32 + n * 6.8, -21.5, 4.8, 3.4);
	site.box(-10, -23, 7, 8, "brick");
	if (light.lamps > 0) {
		glow(pen, 48, -8, 20, palette.warm, 0.6 * light.lamps);
		for (let n = 0; n < 7; n++) {
			pen.fillStyle = alpha(palette.warm, 0.32 * light.lamps * (1 - n / 7));
			pen.fillRect(-38 + Math.sin(time * 1.4 + n) * 3, 10 + n * 4.6, 66, 1.5);
		}
	}
	pen.restore();
}

/** Where there is no water: an avenue, with larger cars in front. */
function street(pen: Pen, moment: Moment, lit: Moment, light: Light, wide: number, hour: number): void {
	const { time, seed, density, palette } = moment;
	const { inks, warm, deep, shine } = palette;
	const deepness = TALL - SHORE;
	stamp(
		pen,
		lit,
		"street",
		[wide, deepness],
		(own) => {
			const site = siteOf(own, light, palette, seed, 0);
			const ground = own.createLinearGradient(0, 0, 0, deepness);
			ground.addColorStop(0, blend(site.tone("steel", 0.6), site.tone("slate", 0.8), 0.5));
			ground.addColorStop(1, site.tone("slate", 1));
			own.fillStyle = ground;
			own.fillRect(0, 0, wide, deepness);
			own.fillStyle = site.tone("stone", 0.6);
			own.fillRect(0, 0, wide, 11);
			own.fillStyle = site.tone("stone", 1);
			own.fillRect(0, 11, wide, 2.6);
			own.fillStyle = site.tone("pale", 0.1);
			for (let x = 20; x < wide; x += 74) own.fillRect(x, 76, 38, 3);
			own.fillStyle = site.tone("stone", 0.4);
			own.fillRect(0, 146, wide, deepness - 146);
			own.fillStyle = site.tone("stone", 1);
			own.fillRect(0, 142, wide, 4);
		},
		{ x: -wide / 2, y: SHORE },
	);
	mirror(pen, moment, wide, 16, 0.1 + light.lamps * 0.14, 0);
	const span = wide + 300;
	const site = siteOf(pen, light, palette, seed, 0);
	for (const [lane, y, size] of [
		[-1, SHORE + 56, 1.15],
		[1, SHORE + 124, 1.6],
	] as const)
		for (let n = 0; n < 5 * (0.5 + density) * (wide / 1200); n++) {
			const isOut = eased(busyAt(hour) * 1.3 - random(seed + lane, n, 131), -0.02, 0.02);
			if (isOut <= 0) continue;
			const run = (n + random(seed + lane, n, 132) * 0.5) * (span / 5) + lane * time * (46 + lane * 6);
			const x = wrapped(run, span) - span / 2;
			pen.save();
			pen.globalAlpha = isOut;
			pen.translate(x, y);
			pen.scale(lane * size, size);
			pen.fillStyle = alpha(deep, 0.35);
			pen.beginPath();
			pen.ellipse(0, 0.5, 31, 3, 0, 0, TURN);
			pen.fill();
			const paint = (["pale", "brick", "glass", "slate", "tile"] as const)[(n * 3 + (lane > 0 ? 1 : 0)) % 5]!;
			site.form([-28, -3, -29, -11, -22, -13, -13, -22, 7, -22, 16, -13, 27, -10.5, 28, -3], paint, 0.3);
			site.form([-18, -13, -11, -20, -3, -20, -3, -13], "glass", 0.85);
			site.form([-1, -13, -1, -20, 6, -20, 13, -13], "glass", 0.85);
			site.form([-28, -3, -28.6, -6, 28, -6, 28, -3], paint, 0.9);
			for (const wheel of [-17, 17]) {
				pen.fillStyle = deep;
				disc(pen, wheel, -3.5, 5);
				pen.fillStyle = site.tone("steel", 0.3);
				disc(pen, wheel, -3.5, 2.3);
			}
			if (light.lamps > 0.1) {
				const beam = pen.createLinearGradient(26, 0, 96, 0);
				beam.addColorStop(0, alpha(warm, 0.42 * light.lamps * isOut));
				beam.addColorStop(1, alpha(warm, 0));
				pen.fillStyle = beam;
				pen.beginPath();
				pen.moveTo(27, -9);
				pen.lineTo(96, -13);
				pen.lineTo(96, 3);
				pen.lineTo(27, -5);
				pen.fill();
				pen.fillStyle = blend(warm, shine, 0.6);
				pen.fillRect(25, -10, 3, 3);
				pen.fillStyle = inks[1];
				pen.fillRect(-29.4, -10.5, 2.6, 3.4);
				glow(pen, -29, -9, 12, inks[1], 0.6 * light.lamps * isOut);
			}
			pen.restore();
		}
	pen.globalAlpha = 1;
}
