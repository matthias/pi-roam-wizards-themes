// A space arcade: a game from the time of large pixels that plays itself. A fleet marches down in formation, a cannon takes
// it apart from behind shields that crumble, and now and then a saucer passes. All on one grid, on the glass of an old tube.

import { alpha } from "../../kit/tokens.ts";
import { blend, eased, type Moment, type Pen, random, stamp, wrapped } from "./kit.ts";
import { inPixels, mesh, pixels, screen, spot, steps, texture, write } from "./pixel.ts";

/** Lines the picture has. */
const LINES = 232;

export const SHIP = [
	".......o.......",
	"......o#o......",
	"......o#o......",
	".....o###o.....",
	".....#+++#.....",
	"..o..#+++#..o..",
	"..#.o#####o.#..",
	"..#o#######o#..",
	".###o##o##o###.",
	"##.###ooo###.##",
	"#...##...##...#",
];
/** Of the fleet, all as large. */
export const FOE = [12, 9] as const;
/** Each kind in two poses: a bell, a moth, an eye. `o` is lit, `+` in the shade, `e` dark, `w` bright. */
export const FLEET = [
	[
		[
			"....oooo....",
			"..oo######..",
			".o########+.",
			"o##ee##ee##+",
			"###we##we##+",
			"##########++",
			"+#.##..##.#+",
			"+..#....#..+",
			".+..#..#..+.",
		],
		[
			"....oooo....",
			"..oo######..",
			".o########+.",
			"o##ee##ee##+",
			"###ew##ew##+",
			"##########++",
			".+#.#..#.#+.",
			"..+.#..#.+..",
			"...+....+...",
		],
	],
	[
		[
			"o..........o",
			"oo...##...oo",
			"o##.o##o.##o",
			"####e##e####",
			"####w##w####",
			".####++####.",
			"..##.++.##..",
			".##......##.",
			".+........+.",
		],
		[
			"............",
			".....##.....",
			"oo..o##o..oo",
			"o###e##e###o",
			"####w##w####",
			"#####++#####",
			"##.#.++.#.##",
			"#..##..##..#",
			"+..........+",
		],
	],
	[
		[
			"..#......#..",
			"...#....#...",
			"..oooooooo..",
			".o##eeee##o.",
			"o##eewwee##+",
			"###eewwee###",
			"+###eeee###+",
			".+########+.",
			".##......##.",
		],
		[
			".#........#.",
			"..#......#..",
			"..oooooooo..",
			".o##eeee##o.",
			"o##ewweee##+",
			"###ewweee###",
			"+###eeee###+",
			".+########+.",
			"...##..##...",
		],
	],
] as const;
export const SAUCER = [
	".....oooooo.....",
	"...oo######+....",
	"..o#########++..",
	".##w##w##w##w#+.",
	"o##############+",
	"..+++.++++.+++..",
	"...+........+...",
];
const CANNON = [
	".......o.......",
	".......#.......",
	"......o#+......",
	"......o#+......",
	"..oooo###oooo..",
	".o###########+.",
	"o#############+",
	"##+##+##+##+##+",
	"+++++++++++++++",
];

const ACROSS = 11;
const DOWN = 5;
const COUNT = ACROSS * DOWN;
const KINDS = [2, 0, 0, 1, 1] as const;
/** Seconds between two shots, and for a whole game: the last ones are the new fleet on its way in. */
const BEAT = 0.95;
const FIRST = 4.2;
const GAME = COUNT * BEAT + 9;
const FLIGHT = 0.42;
/** Seconds a step of the fleet takes. */
const STEP = 0.42;
const FALL = 1.5;
const GROUND = 17;
const SHIELD = [27, 17] as const;
const SHIELDS = 4;

/** Smooth noise, 0 to 1, for clouds of dust. */
function dust(seed: number, x: number, y: number): number {
	const at = (one: number, other: number) => random(seed, one + 500, other + 500);
	const [left, top] = [Math.floor(x), Math.floor(y)];
	const [across, down] = [eased(x - left), eased(y - top)];
	const above = at(left, top) * (1 - across) + at(left + 1, top) * across;
	const below = at(left, top + 1) * (1 - across) + at(left + 1, top + 1) * across;
	return above * (1 - down) + below * down;
}

function space(pen: Pen, { seed, palette }: Moment, across: number, down: number): void {
	const { inks, deep, isDark, ground, shine } = palette;
	const [air, blue, pink] = inks;
	const count = 9;
	const base = steps(
		isDark
			? [
					[0, blend(ground, deep, 0.7)],
					[0.4, blend(deep, air, 0.6)],
					[0.75, blend(air, blue, 0.28)],
					[1, blend(air, blue, 0.55)],
				]
			: [
					[0, blend(air, shine, 0.55)],
					[0.5, air],
					[1, blend(air, blue, 0.42)],
				],
		count,
	);
	const rose = base.map((color, n) => blend(color, pink, (n / count) * (isDark ? 0.62 : 0.55)));
	texture(pen, across, down, [...base, ...rose], (x, y) => {
		const [wide, high] = [x / 74 + y / 190, y / 52 - x / 260];
		const cloud =
			dust(seed, wide, high) * 0.52 +
			dust(seed + 1, wide * 2.3, high * 2.3) * 0.3 +
			dust(seed + 2, wide * 5, high * 5) * 0.18;
		// A band of dust from corner to corner.
		const band = 1 - Math.min(1, Math.abs(y / down - 0.75 + (x / across) * 0.55) * 1.9);
		const much = Math.min(0.999, Math.max(0, (cloud - 0.32) * 1.5 * (0.35 + band)));
		const level = Math.min(count, Math.floor(much * count + mesh(x, y)));
		const isRose = dust(seed + 7, x / 90, y / 70) + (mesh(x + 1, y + 2) - 0.5) * 0.3 > 0.52;
		return level + (isRose ? count + 1 : 0);
	});
}

function planet(pen: Pen, { seed, palette }: Moment, size: number): void {
	const { inks, warm, deep, shine, isDark } = palette;
	const [air, blue, pink] = inks;
	const middle = size / 2;
	const radius = size * 0.3;
	const bands = [pink, blend(pink, warm, 0.5), warm, blend(pink, warm, 0.35), pink, blend(pink, blue, 0.45), blue];
	const night = isDark ? deep : blend(blue, deep, 0.55);
	for (let y = 0; y < size; y++)
		for (let x = 0; x < size; x++) {
			const [across, up] = [x + 0.5 - middle, y + 0.5 - middle];
			const far = Math.hypot(across, up) / radius;
			const isOn = far < 1;
			const tilted = [across, (up + across * 0.24) * 3.6] as const;
			const round = Math.hypot(...tilted) / radius;
			const isRing = round > 1.24 && round < 1.72 && !(round > 1.47 && round < 1.52);
			if (isRing && (!isOn || up > across * -0.24)) {
				// The planet's shadow lies on the ring behind it, to the lower right.
				const isShaded = across > 0 && up < across * -0.24 + 6 && round < 1.72 && across < radius * 1.5 && !isOn;
				const grain = random(seed, Math.floor(round * 34), 3);
				const color = blend(grain > 0.5 ? warm : blue, isDark ? air : shine, 0.12 + grain * 0.35);
				pen.fillStyle = isShaded && mesh(x, y) > 0.35 ? blend(color, night, 0.6) : color;
				pen.fillRect(x, y, 1, 1);
			} else if (isOn) {
				// As on a ball: the bands bend, and the light falls off.
				const deepness = Math.sqrt(1 - far * far);
				const long = Math.atan2(across / radius, deepness);
				const wave = Math.sin(long * 7 + seed) * 0.05 + Math.sin(long * 15 + up * 0.35) * 0.035;
				const storm = Math.hypot(long * 1.3 - 0.1, (up / radius - 0.3) * 2.6) < 0.32;
				const band = Math.min(6, Math.max(0, Math.floor((up / radius + across * 0.0032 + wave + 1) * 3.5)));
				const color = storm ? blend(warm, shine, 0.35) : bands[band]!;
				const light = (-across * 0.62 - up * 0.52) / radius + deepness * 0.62;
				const level = Math.floor((light + 0.35) * 3.4 + mesh(x, y));
				pen.fillStyle =
					level <= 0
						? blend(color, night, 0.88)
						: level === 1
							? blend(color, night, 0.55)
							: level === 2
								? blend(color, night, 0.2)
								: level === 3
									? color
									: blend(color, shine, 0.32);
				pen.fillRect(x, y, 1, 1);
			}
		}
}

/** The moon the cannon stands on. */
function soil(pen: Pen, { seed, palette }: Moment, across: number): void {
	const { inks, deep, isDark, warm, shine } = palette;
	const [air, blue, pink] = inks;
	const lit = isDark ? blend(blend(blue, pink, 0.4), shine, 0.25) : blend(blend(blue, pink, 0.35), shine, 0.35);
	const dark = isDark ? blend(deep, air, 0.6) : blend(blue, deep, 0.45);
	for (let x = 0; x < across; x++) {
		const top = Math.round(5 + Math.sin(x * 0.031 + seed) * 2 + Math.sin(x * 0.083) * 1.2);
		for (let y = top; y < GROUND + 8; y++) {
			const share = (y - top) / 16 + (random(seed, x, y) - 0.5) * 0.2;
			pen.fillStyle = y === top ? lit : blend(lit, dark, 0.3 + (share > mesh(x, y) ? 0.6 : 0.15));
			pen.fillRect(x, y, 1, 1);
		}
	}
	for (let n = 0; n < across / 26; n++) {
		const [x, y] = [random(seed, n, 41) * across, 10 + random(seed, n, 42) * 12];
		const wide = 3 + random(seed, n, 43) * 7;
		pen.fillStyle = blend(lit, shine, 0.2);
		spot(pen, x, y + 1, wide, wide * 0.3);
		pen.fillStyle = dark;
		spot(pen, x, y, wide, wide * 0.3);
	}
	// Someone lives here.
	const home = Math.round(across * 0.13);
	pen.fillStyle = dark;
	spot(pen, home, 6, 9, 6);
	pen.fillStyle = blend(dark, lit, 0.6);
	spot(pen, home - 2, 4, 5, 3);
	pen.fillStyle = warm;
	for (const x of [-5, -1, 3]) pen.fillRect(home + x, 5, 2, 2);
	pen.fillStyle = dark;
	pen.fillRect(home + 14, 0, 1, 8);
}

type Bomb = {
	readonly at: number;
	readonly lands: number;
	readonly x: number;
	readonly from: number;
	readonly to: number;
};
type Hit = {
	readonly at: number;
	readonly shield: number;
	readonly x: number;
	readonly y: number;
	readonly isShot: boolean;
};

/** One game, worked out from its number: who is shot when, what falls where, and what it does to the shields. */
function planOf(seed: number, game: number, width: number, tall: number) {
	const order = Array.from({ length: COUNT }, (_, n) => n).toSorted(
		(one, other) =>
			Math.floor(other / ACROSS) * 0.42 +
			random(seed + game, other, 1) -
			(Math.floor(one / ACROSS) * 0.42 + random(seed + game, one, 1)),
	);
	const gap = Math.min(18, (width * 0.6) / ACROSS);
	const fleetWide = gap * (ACROSS - 1) + FOE[0];
	const swing = Math.max(4, Math.min(width * 0.13, (width - fleetWide) / 2 - 2));
	/** They step aside together, and lower at each end; at the start they come in from above. */
	const placeOf = (n: number, at: number): readonly [number, number] => {
		const step = Math.floor(at / STEP);
		const side = Math.abs(wrapped(step / 12, 2) - 1) * 2 - 1;
		const enter = 1 - eased(at, 0, 3.2);
		const row = Math.floor(n / ACROSS);
		return [
			Math.round(width * 0.54 - fleetWide / 2 + (n % ACROSS) * gap + side * swing),
			Math.round(tall * 0.13 + row * 13 + Math.floor(step / 12) * 3 - enter * (tall * 0.13 + 74)),
		];
	};
	const hitAt = (turn: number) => FIRST + turn * BEAT;
	const shieldTop = tall - GROUND - 38;
	const shieldLeft = (n: number) => Math.round(width * (0.2 + (n * 0.68) / (SHIELDS - 1)) - SHIELD[0] / 2);
	const hits: Hit[] = [];
	const shieldAt = (x: number) => {
		for (let n = 0; n < SHIELDS; n++) if (x >= shieldLeft(n) && x < shieldLeft(n) + SHIELD[0]) return n;
		return undefined;
	};
	order.forEach((n, turn) => {
		const x = placeOf(n, hitAt(turn))[0] + 6;
		const shield = shieldAt(x);
		if (shield !== undefined)
			hits.push({ at: hitAt(turn) - FLIGHT, shield, x: x - shieldLeft(shield), y: 0, isShot: true });
	});
	const bombs: Bomb[] = [];
	for (let at = 4.6; at < hitAt(COUNT) - 2; at += 0.75 + random(seed + game, bombs.length, 51) * 1.1) {
		const shot = Math.max(0, Math.floor((at - FIRST) / BEAT) + 2);
		const alive = order.slice(shot);
		if (alive.length === 0) break;
		const [left, top] = placeOf(alive[Math.floor(random(seed + game, bombs.length, 52) * alive.length)]!, at);
		const [x, from] = [left + 6, top + 8];
		const shield = shieldAt(x);
		const before =
			shield === undefined
				? 0
				: hits.filter((hit) => hit.shield === shield && !hit.isShot && Math.abs(hit.x - x + shieldLeft(shield)) < 4)
						.length;
		const isThrough = shield === undefined || before > 2;
		const to = isThrough ? tall - GROUND + 1 : shieldTop + 1 + before * 5;
		const lands = at + ((to - from) / tall) * FALL * 1.5;
		bombs.push({ at, lands, x, from, to });
		if (!isThrough) hits.push({ at: lands, shield, x: x - shieldLeft(shield), y: 1 + before * 5, isShot: false });
	}
	return { order, placeOf, hitAt, shieldTop, shieldLeft, hits, bombs };
}

const PLANS = new Map<string, ReturnType<typeof planOf>>();
function plan(...of: Parameters<typeof planOf>) {
	const key = of.join();
	const found = PLANS.get(key) ?? planOf(...of);
	if (PLANS.size > 8) PLANS.clear();
	PLANS.set(key, found);
	return found;
}

function shield(
	pen: Pen,
	colors: Readonly<Record<"lit" | "body" | "shade", string>>,
	hits: readonly Hit[],
	seed: number,
): void {
	const [wide, tall] = SHIELD;
	for (let y = 0; y < tall; y++)
		for (let x = 0; x < wide; x++) {
			const side = Math.min(x, wide - 1 - x);
			if (side + y < 5) continue;
			if (y > 10 && Math.abs(x - (wide - 1) / 2) < 4.5 + (y - 11) * 0.5) continue;
			const isGone = hits.some((hit) =>
				hit.isShot
					? Math.abs(x - hit.x) < 1
					: Math.hypot((x - hit.x) * 0.9, y - hit.y) < 3.1 + random(seed + Math.round(hit.at * 9), x, y) * 2.2,
			);
			if (isGone) continue;
			const isJoint = y % 4 === 3 || (x + (Math.floor(y / 4) % 2) * 3) % 6 === 5;
			pen.fillStyle =
				side + y < 7 || y === 0 ? colors.lit : isJoint || side > wide / 3 + 4 ? colors.shade : colors.body;
			pen.fillRect(x, y, 1, 1);
		}
}

export function arcade(pen: Pen, moment: Moment): void {
	const size = Math.max(1, Math.round(Math.min(moment.height / LINES, moment.width / 250)));
	inPixels(pen, moment, size, (own, across, down) => playItself(own, moment, across, down));
	screen(pen, moment, size);
}

function playItself(pen: Pen, moment: Moment, width: number, tall: number): void {
	const { time, density, seed, palette } = moment;
	const { inks, warm, deep, shine, isDark } = palette;
	const [, blue, pink] = inks;
	stamp(pen, moment, "space", [width, tall], (own) => space(own, moment, width, tall));
	const star = isDark ? shine : blend(blue, deep, 0.35);
	for (let n = 0; n < 70 + density * 190; n++) {
		const near = random(seed, n, 11) ** 2.4;
		const x = Math.floor(random(seed, n, 13) * width);
		const y = Math.floor(wrapped(random(seed, n, 12) * (tall + 6) + time * (0.7 + near * 11), tall + 6)) - 3;
		const twinkle = 0.75 + 0.25 * Math.sin(time * (0.7 + random(seed, n, 15)) + n);
		pen.fillStyle = alpha(
			n % 9 === 0 ? warm : n % 7 === 0 ? pink : star,
			((isDark ? 0.45 : 0.3) + near * 0.55) * twinkle,
		);
		pen.fillRect(x, y, 1, near > 0.5 ? 2 : 1);
		if (near > 0.82) {
			pen.fillStyle = alpha(star, 0.3 * twinkle);
			pen.fillRect(x - 1, y, 3, 1);
			pen.fillRect(x, y - 1, 1, 4);
		}
	}
	const world = 148;
	const drift = Math.sin(time * 0.017);
	stamp(pen, moment, "planet", [world, world], (own) => planet(own, moment, world), {
		x: Math.round(width * 0.8 - world / 2 + 7 * drift),
		y: Math.round(tall * 0.55 - world / 2),
	});
	stamp(
		pen,
		moment,
		"moon",
		[17, 17],
		(own) => {
			for (let y = 0; y < 17; y++)
				for (let x = 0; x < 17; x++) {
					const [across, up] = [x - 8, y - 8];
					if (Math.hypot(across, up) > 7.6) continue;
					const light = (-across * 0.7 - up * 0.6) / 8 + 0.35 + (mesh(x, y) - 0.5) * 0.5;
					own.fillStyle = blend(
						blend(blue, shine, 0.45),
						isDark ? deep : blend(blue, deep, 0.4),
						light > 0.4 ? 0 : light > 0 ? 0.4 : 0.85,
					);
					own.fillRect(x, y, 1, 1);
				}
		},
		{ x: Math.round(width * 0.2 + 15 * drift), y: Math.round(tall * 0.3) },
	);
	stamp(pen, moment, "soil", [width, GROUND + 8], (own) => soil(own, moment, width), { x: 0, y: tall - GROUND - 5 });
	const home = Math.round(width * 0.13) + 14;
	pen.fillStyle = Math.sin(time * 1.6) > 0.2 ? pink : blend(pink, deep, 0.6);
	pen.fillRect(home, tall - GROUND - 6, 1, 1);

	// The ship and the fleet of the play mode take over.
	if (moment.isPlayed) return;
	const game = Math.floor(time / GAME);
	const now = time - game * GAME;
	const { order, placeOf, hitAt, shieldTop, shieldLeft, hits, bombs } = plan(seed, game, width, tall);
	const dead = Math.min(COUNT, Math.max(0, Math.floor((now - FIRST) / BEAT) + 1));
	const gone = new Set(order.slice(0, dead));
	const colors = [isDark ? blend(blue, shine, 0.4) : blend(blue, deep, 0.12), pink, warm] as const;
	const paints = (color: string) => ({
		"#": color,
		o: blend(color, shine, 0.5),
		"+": blend(color, deep, 0.45),
		e: isDark ? deep : blend(deep, blue, 0.2),
		w: shine,
	});
	const pose = Math.floor(now / STEP) % 2;
	for (let n = 0; n < COUNT; n++) {
		if (gone.has(n)) continue;
		const row = Math.floor(n / ACROSS);
		const kind = KINDS[row]!;
		const [x, y] = placeOf(n, now);
		const color =
			kind === 2 ? colors[0] : row === 2 || row === 4 ? blend(colors[kind + 1]!, blue, 0.28) : colors[kind + 1]!;
		stamp(pen, moment, `fleet ${row} ${pose}`, FOE, (own) => pixels(own, FLEET[kind][pose]!, paints(color)), {
			x,
			y,
		});
	}
	const steel = isDark ? blend(blue, shine, 0.55) : blend(blue, deep, 0.5);
	for (let n = 0; n < SHIELDS; n++) {
		const ofIt = hits.filter((hit) => hit.shield === n && hit.at <= now);
		const color = isDark ? blend(blue, pink, 0.35) : blend(blend(blue, pink, 0.4), deep, 0.25);
		stamp(
			pen,
			// Painted anew after each hit.
			{ ...moment, seed: seed + game * 997 + ofIt.length * 7919 },
			`shield ${n}`,
			SHIELD,
			(own) =>
				shield(
					own,
					{ lit: blend(color, shine, 0.55), body: color, shade: blend(color, deep, 0.55) },
					ofIt,
					seed + game,
				),
			{
				x: shieldLeft(n),
				y: shieldTop,
				opacity: 1 - eased(now, GAME - 1.4, GAME) + (now < 1.4 ? eased(now, 0, 1.4) - 1 : 0),
			},
		);
	}
	for (const { at, lands, x, from, to } of bombs) {
		if (now < at || now > lands + 0.3) continue;
		if (now > lands) {
			pen.fillStyle = alpha(warm, 1 - (now - lands) / 0.3);
			for (const [dx, dy] of [
				[-3, -1],
				[3, -1],
				[-2, -3],
				[2, -3],
				[0, -4],
				[0, -1],
			] as const)
				pen.fillRect(x + dx, to + dy, 1, 1);
			continue;
		}
		const y = Math.round(from + ((to - from) * (now - at)) / (lands - at));
		const bend = Math.floor(y / 4) % 2;
		pen.fillStyle = blend(pink, shine, 0.3);
		for (let n = 0; n < 6; n++) pen.fillRect(x + (Math.floor((n + bend * 2) / 2) % 2 === 0 ? 0 : 1), y - n, 1, 1);
	}

	const cannonY = tall - GROUND - 9;
	/** The cannon is under its next one when it shoots. */
	const aimOf = (turn: number) =>
		turn < 0 || turn >= COUNT ? width * 0.54 : placeOf(order[turn]!, hitAt(turn))[0] + 6;
	const turn = Math.floor((now - FIRST + FLIGHT) / BEAT) + 1;
	const since = now - (hitAt(turn - 1) - FLIGHT);
	const [from, to] = [aimOf(Math.min(COUNT, turn - 1)), aimOf(Math.min(COUNT, turn))];
	const cannonX = Math.round(from + (to - from) * eased(turn <= 0 ? 0 : since / BEAT, 0.1, 0.88));
	for (let shot = Math.max(0, turn - 1); shot <= Math.min(COUNT - 1, turn); shot++) {
		const flown = 1 - (hitAt(shot) - now) / FLIGHT;
		if (flown < 0 || flown > 1) continue;
		const [x, top] = placeOf(order[shot]!, hitAt(shot));
		const y = Math.round(cannonY - 2 + (top + 6 - cannonY + 2) * flown);
		pen.fillStyle = alpha(warm, 0.3);
		pen.fillRect(x + 5, y, 3, 9);
		pen.fillStyle = blend(warm, shine, 0.45);
		pen.fillRect(x + 6, y, 1, 7);
	}
	for (let shot = Math.max(0, dead - 2); shot < dead; shot++) {
		const age = (now - hitAt(shot)) / 0.85;
		if (age < 0 || age > 1) continue;
		const n = order[shot]!;
		const [x, y] = placeOf(n, hitAt(shot));
		for (let bit = 0; bit < 26; bit++) {
			const way = random(seed + n, bit, 21) * 6.283;
			const out = (2 + random(seed + n, bit, 22) * 12) * Math.sqrt(age);
			pen.fillStyle = alpha(bit % 3 === 0 ? warm : bit % 3 === 1 ? pink : shine, 1 - age);
			const large = age < 0.4 && bit % 2 === 0 ? 2 : 1;
			pen.fillRect(Math.round(x + 6 + Math.cos(way) * out), Math.round(y + 4 + Math.sin(way) * out), large, large);
		}
	}
	const cross = wrapped(time + 22, 47) / 13;
	if (cross < 1) {
		const x = Math.round(-20 + cross * (width + 40));
		for (let n = 1; n < 9; n++) {
			pen.fillStyle = alpha(pink, 0.4 - n * 0.045);
			pen.fillRect(x - n * 2, Math.round(tall * 0.07) + 3 + (n % 2), 1, 1);
		}
		stamp(pen, moment, "saucer", [16, 7], (own) => pixels(own, SAUCER, paints(blend(pink, warm, 0.35))), {
			x,
			y: Math.round(tall * 0.07),
		});
	}
	// It jerks back as it fires.
	const kick = turn > 0 && since < 0.12 ? 1 : 0;
	stamp(pen, moment, "cannon", [15, 9], (own) => pixels(own, CANNON, paints(steel)), {
		x: cannonX - 7,
		y: cannonY + kick,
	});
	if (kick) {
		pen.fillStyle = blend(warm, shine, 0.5);
		pen.fillRect(cannonX - 1, cannonY - 1, 3, 2);
	}
	const ink = shine;
	const score = [...gone].reduce((sum, n) => sum + (3 - Math.ceil(Math.floor(n / ACROSS) / 2)) * 10, 0);
	write(pen, String(score + (game % 90) * 1000).padStart(6, "0"), width - 30, tall - 8, ink);
	for (let n = 0; n < 3; n++) {
		pen.fillStyle = blend(steel, ink, 0.3);
		pen.fillRect(width - 58 + n * 8, tall - 5, 6, 2);
		pen.fillRect(width - 56 + n * 8, tall - 7, 2, 2);
	}
}
