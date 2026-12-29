// The buildings some cities are known by, in simple shapes of our own. Only what is old enough that nobody holds a right to
// how it looks, or stands in the open where the law lets everyone draw it.

import type { Site } from "./city-parts.ts";
import { TURN } from "./kit.ts";

export type Landmark = {
	/** From the middle of the picture, in units. */
	readonly at: number;
	/** Other buildings of its row leave this much room, to each side. */
	readonly room: number;
	/** 0 the farthest row, 2 the nearest. */
	readonly row: 0 | 1 | 2;
	readonly paint: (site: Site) => void;
	/** What of it moves. */
	readonly turn?: (site: Site, time: number) => void;
};

const mirrored = (paint: (side: 1 | -1) => void) => {
	paint(-1);
	paint(1);
};

/** A box whose middle is at `x`. */
const block = (
	{ box }: Site,
	x: number,
	y: number,
	wide: number,
	tall: number,
	...how: [Parameters<Site["box"]>[4], number?]
) => box(x - wide / 2, y, wide, tall, ...how);
const tip = (
	{ spire }: Site,
	x: number,
	y: number,
	wide: number,
	tall: number,
	...how: [Parameters<Site["box"]>[4], number?]
) => spire(x - wide / 2, y, wide, tall, ...how);
const cupola = (
	{ dome }: Site,
	x: number,
	y: number,
	wide: number,
	tall: number,
	...how: [Parameters<Site["box"]>[4], number?]
) => dome(x - wide / 2, y, wide, tall, ...how);
const stroke = (
	{ pen, tone }: Site,
	material: Parameters<Site["tone"]>[0],
	thick: number,
	points: readonly number[],
	flood = 0,
) => {
	pen.strokeStyle = tone(material, 0.5, flood);
	pen.lineWidth = thick;
	pen.beginPath();
	for (let at = 0; at < points.length; at += 2) pen.lineTo(points[at]!, points[at + 1]!);
	pen.stroke();
};

/** Vienna: the south tower, the steep roof with its pattern of tiles, and the stump of the north tower. */
function stephansdom(site: Site): void {
	const { box, form, pen, tone, arches } = site;
	box(-6, 0, 128, 46, "stone", 0.8);
	arches(4, -6, 112, 32, 7);
	form([-8, -46, 6, -104, 112, -104, 124, -46], "slate", 0.35, 0.4);
	// The tiles lie in a zigzag.
	pen.lineWidth = 2.4;
	for (let row = 0; row < 5; row++) {
		pen.strokeStyle = tone(row % 2 === 0 ? "gold" : "copper", 0.3, 0.6);
		pen.beginPath();
		const inset = 3 + (5 - row) * 2.6;
		for (let n = 0; n <= 16; n++) pen.lineTo(-4 + inset + (n / 16) * (124 - inset * 2), -52 - row * 10 - (n % 2) * 7);
		pen.stroke();
	}
	block(site, 108, 0, 24, 92, "stone", 0.8);
	cupola(site, 108, -92, 16, 13, "copper", 0.5);
	tip(site, 108, -103, 4, 9, "copper", 0.5);
	for (const [y, wide, tall] of [
		[0, 34, 72],
		[-72, 28, 42],
		[-114, 20, 34],
	] as const) {
		block(site, -14, y, wide, tall, "stone", 0.9);
		mirrored((side) => tip(site, -14 + (side * wide) / 2, y - tall + 6, 6, 24, "stone", 0.9));
	}
	arches(-26, -78, 24, 28, 2);
	arches(-22, -118, 16, 22, 2);
	tip(site, -14, -146, 19, 96, "stone", 0.9);
	mirrored((side) => tip(site, -14 + side * 8, -140, 5, 26, "stone", 0.9));
	stroke(site, "gold", 1.2, [-14, -240, -14, -250], 0.8);
}

/** Vienna: the dome between two columns. */
function karlskirche(site: Site): void {
	const { box, form, arches } = site;
	box(-74, 0, 148, 34, "pale", 0.8);
	mirrored((side) => {
		block(site, side * 64, 0, 26, 44, "pale", 0.8);
		cupola(site, side * 64, -44, 26, 15, "copper", 0.5);
		block(site, side * 38, 0, 11, 88, "pale", 0.9);
		block(site, side * 38, -88, 14, 4, "stone", 0.9);
		cupola(site, side * 38, -92, 9, 9, "gold", 0.7);
	});
	arches(-72, -2, 20, 24, 1);
	arches(52, -2, 20, 24, 1);
	box(-24, 0, 48, 36, "stone", 0.9);
	for (let n = 0; n < 6; n++) block(site, -20 + n * 8, -2, 3, 30, "pale", 1);
	form([-28, -36, 0, -50, 28, -36], "pale", 0.3, 0.9);
	block(site, 0, -44, 50, 36, "pale", 0.8);
	arches(-22, -50, 44, 24, 3);
	cupola(site, 0, -80, 56, 46, "copper", 0.6);
	block(site, 0, -124, 10, 13, "pale", 0.8);
	cupola(site, 0, -137, 11, 9, "copper", 0.6);
	stroke(site, "gold", 1.2, [0, -145, 0, -155], 0.8);
}

const WHEEL = 62;
function wheel({ pen, tone, light, palette }: Site, time: number): void {
	pen.save();
	pen.translate(0, -WHEEL - 14);
	pen.strokeStyle = tone("brick", 0.4, 0.8);
	for (const [radius, thick] of [
		[WHEEL, 2.2],
		[WHEEL - 6, 1.2],
	] as const) {
		pen.lineWidth = thick;
		pen.beginPath();
		pen.arc(0, 0, radius, 0, TURN);
		pen.stroke();
	}
	pen.lineWidth = 0.7;
	pen.beginPath();
	const turned = time * 0.02;
	for (let n = 0; n < 30; n++) {
		const way = (n / 30) * TURN + turned;
		pen.moveTo(0, 0);
		pen.lineTo(Math.cos(way) * WHEEL, Math.sin(way) * WHEEL);
	}
	pen.stroke();
	for (let n = 0; n < 15; n++) {
		const way = (n / 15) * TURN + turned;
		const [x, y] = [Math.cos(way) * (WHEEL + 2), Math.sin(way) * (WHEEL + 2)];
		pen.fillStyle = tone("brick", 0.25, 1);
		pen.fillRect(x - 5.5, y - 3.5, 11, 8);
		pen.fillStyle = light.lamps > 0.5 ? palette.warm : tone("glass", 0.6);
		pen.fillRect(x - 4, y - 1.5, 8, 3);
	}
	pen.restore();
}

function wheelStand(site: Site): void {
	mirrored((side) => stroke(site, "steel", 3.4, [side * 34, 0, 0, -WHEEL - 14], 0.5));
	block(site, 0, 0, 56, 8, "pale", 0.5);
}

/** Vienna: a slender shaft with a round cabin, far out by the river. */
function donauturm(site: Site): void {
	site.form([-7, 0, -2.6, -196, 2.6, -196, 7, 0], "stone", 0.35, 0.3);
	site.form([-7, -186, -16, -198, 16, -198, 7, -186], "steel", 0.5, 0.6);
	block(site, 0, -198, 32, 7, "glass", 0.9);
	block(site, 0, -205, 22, 6, "stone", 0.6);
	block(site, 0, -211, 26, 4, "glass", 0.9);
	site.form([-3, -215, -0.8, -262, 0.8, -262, 3, -215], "brick", 0.4, 0.3);
	site.beacon(0, -262);
}

/** Berlin: a gate of six columns with a chariot on it. */
function gate(site: Site): void {
	for (let n = 0; n < 6; n++) block(site, -45 + n * 18, 0, 7, 50, "stone", 1);
	site.box(-54, -50, 108, 14, "stone", 1);
	site.box(-34, -64, 68, 8, "stone", 1);
	mirrored((side) => {
		block(site, side * 74, 0, 28, 30, "stone", 0.8);
		site.form([side * 57, -30, side * 74, -38, side * 91, -30], "stone", 0.3, 0.8);
	});
	for (let n = 0; n < 4; n++) site.form([-14 + n * 7, -72, -11 + n * 7, -83, -8 + n * 7, -72], "copper", 0.5, 0.8);
	site.form([10, -72, 13, -90, 17, -72], "copper", 0.5, 0.8);
}

/** A church with a large dome and a small one at each side. */
function cathedral(site: Site, material: "copper" | "slate" | "pale" = "copper"): void {
	site.box(-60, 0, 120, 56, "stone", 0.8);
	site.arches(-54, -4, 108, 34, 7);
	mirrored((side) => {
		block(site, side * 48, -56, 24, 26, "stone", 0.8);
		cupola(site, side * 48, -82, 25, 22, material, 0.6);
		tip(site, side * 48, -103, 4, 12, "gold", 0.7);
	});
	block(site, 0, -56, 58, 30, "stone", 0.8);
	site.arches(-26, -60, 52, 20, 6);
	cupola(site, 0, -86, 64, 50, material, 0.6);
	block(site, 0, -134, 11, 14, "stone", 0.8);
	tip(site, 0, -148, 9, 20, "gold", 0.8);
}

/** Berlin: a column with a golden figure. */
function victory(site: Site): void {
	block(site, 0, 0, 40, 14, "brick", 0.6);
	block(site, 0, -14, 28, 16, "stone", 0.8);
	block(site, 0, -30, 10, 86, "stone", 0.8);
	for (let n = 0; n < 3; n++) block(site, 0, -44 - n * 24, 12, 4, "gold", 0.8);
	block(site, 0, -116, 16, 4, "stone", 0.8);
	site.form([-4, -120, -12, -146, -1, -136, 0, -148, 3, -136, 12, -142, 4, -120], "gold", 0.2, 1);
}

/** Paris: the iron tower. At night only its beacon is lit, not the show of lights on it, which is a work of its own. */
function eiffel(site: Site): void {
	const { pen, tone } = site;
	const half = (up: number) => 4 + 50 * (1 - up / 250) ** 3.1;
	mirrored((side) => {
		pen.fillStyle = tone("brick", side === Math.sign(site.light.from) ? 0.45 : 0.85);
		pen.beginPath();
		for (let up = 0; up <= 236; up += 6) pen.lineTo(side * half(up), -up);
		for (let up = 236; up >= 0; up -= 6)
			pen.lineTo(up > 116 ? 0 : side * Math.max(0, half(up) * (0.52 + up * 0.0008) - up * 0.05), -up);
		pen.fill();
	});
	// Through the iron one sees the sky.
	pen.strokeStyle = blendOf(site);
	pen.lineWidth = 0.9;
	pen.beginPath();
	for (let up = 6; up < 226; up += 9) {
		const [low, high] = [half(up) * 0.92, half(up + 8) * 0.92];
		const inner = up > 116 ? 0 : 0.56;
		mirrored((side) => {
			pen.moveTo(side * low, -up);
			pen.lineTo(side * high * inner, -up - 8);
			pen.moveTo(side * low * inner, -up);
			pen.lineTo(side * high, -up - 8);
		});
	}
	pen.stroke();
	block(site, 0, -58, half(58) * 2 + 8, 6, "brick");
	block(site, 0, -114, half(114) * 2 + 6, 5, "brick");
	block(site, 0, -234, 11, 8, "brick");
	stroke(site, "brick", 1.6, [0, -240, 0, -266]);
	site.beacon(0, -266);
}
const blendOf = ({ light }: Site) => light.sky[2];

/** Paris: two blunt towers and a rose between them. */
function notreDame(site: Site): void {
	site.box(20, 0, 84, 44, "stone", 0.8);
	site.form([20, -44, 28, -66, 100, -66, 106, -44], "slate", 0.4, 0.4);
	tip(site, 66, -64, 7, 52, "slate", 0.5);
	mirrored((side) => {
		block(site, side * 21, 0, 25, 98, "stone", 0.9);
		site.arches(side * 21 - 11, -58, 22, 34, 2);
	});
	site.box(-10, 0, 20, 62, "stone", 0.9);
	site.pen.fillStyle = site.tone("glass", 0.9, 1);
	site.pen.beginPath();
	site.pen.arc(0, -46, 8, 0, TURN);
	site.pen.fill();
	site.arches(-30, -2, 60, 22, 3);
}

/** Paris: white domes on a hill. */
function sacreCoeur(site: Site): void {
	site.form([-150, 0, -70, -44, 70, -44, 150, 0], "leaf", 0.6);
	site.box(-34, -40, 68, 28, "pale", 1);
	site.arches(-16, -40, 32, 20, 3);
	mirrored((side) => {
		block(site, side * 25, -68, 15, 12, "pale", 1);
		cupola(site, side * 25, -80, 16, 24, "pale", 1);
	});
	block(site, 0, -68, 27, 20, "pale", 1);
	cupola(site, 0, -88, 29, 42, "pale", 1);
	block(site, 0, -128, 5, 8, "pale", 1);
}

/** London: the clock tower and the long front beside it. */
function parliament(site: Site): void {
	const { pen, light, palette, tone } = site;
	site.box(-8, 0, 190, 42, "stone", 0.8);
	site.windows(-4, -5, 182, 32, 32, 3, [0.42, 0.66]);
	for (let n = 0; n < 12; n++) tip(site, n * 16, -40, 4, 14, "stone", 0.8);
	block(site, 172, 0, 32, 116, "stone", 0.8);
	site.arches(160, -56, 24, 46, 3);
	mirrored((side) => tip(site, 172 + side * 14, -112, 6, 22, "stone", 0.8));
	stroke(site, "steel", 1, [172, -116, 172, -140]);
	block(site, -24, 0, 24, 134, "stone", 0.9);
	block(site, -24, -108, 28, 28, "stone", 1);
	pen.fillStyle = light.lamps > 0.4 ? palette.warm : tone("pale", 0);
	pen.beginPath();
	pen.arc(-24, -122, 10, 0, TURN);
	pen.fill();
	pen.strokeStyle = palette.deep;
	pen.lineWidth = 1.2;
	pen.beginPath();
	pen.moveTo(-24, -130);
	pen.lineTo(-24, -122);
	pen.lineTo(-18, -119);
	pen.stroke();
	site.form([-39, -136, -33, -152, -15, -152, -9, -136], "slate", 0.4, 0.7);
	block(site, -24, -152, 15, 10, "stone", 1);
	tip(site, -24, -162, 18, 34, "slate", 0.7);
	stroke(site, "gold", 1, [-24, -194, -24, -204], 0.8);
}

/** London: the bridge with two towers. */
function towerBridge(site: Site): void {
	mirrored((side) => {
		site.box(side * 48 - 15, 0, 30, 88, "stone", 0.9);
		site.windows(side * 48 - 10, -28, 20, 48, 3, 4, [0.5, 0.6]);
		mirrored((edge) => {
			block(site, side * 48 + edge * 14, 0, 6, 94, "pale", 0.9);
			tip(site, side * 48 + edge * 14, -94, 7, 17, "slate", 0.7);
		});
		tip(site, side * 48, -88, 26, 34, "slate", 0.7);
		const points: number[] = [];
		for (let n = 0; n <= 14; n++) points.push(side * (62 + n * 7), -70 * (1 - n / 14) ** 1.7 - 16);
		stroke(site, "glass", 3, points, 0.7);
		for (let n = 1; n < 13; n++)
			stroke(
				site,
				"glass",
				0.8,
				[side * (62 + n * 7), -70 * (1 - n / 14) ** 1.7 - 16, side * (62 + n * 7), -14],
				0.7,
			);
	});
	site.box(-34, -66, 68, 8, "glass", 0.8);
	site.box(-164, -10, 328, 5, "steel", 0.6);
	site.arches(-30, 0, 60, 8, 1);
}

/** Prague: the castle on its hill with the cathedral in it. */
function hradschin(site: Site): void {
	site.form([-250, 0, -170, -52, 150, -66, 260, 0], "leaf", 0.55);
	site.box(-160, -48, 300, 30, "pale", 0.8);
	site.windows(-156, -52, 292, 20, 44, 2, [0.4, 0.5]);
	site.form([-164, -78, -154, -90, 134, -90, 144, -78], "tile", 0.4, 0.3);
	site.box(-42, -84, 92, 34, "stone", 0.9);
	site.form([-42, -118, -32, -140, 42, -140, 50, -118], "copper", 0.4, 0.4);
	for (const x of [-38, -20]) {
		block(site, x, -84, 14, 62, "stone", 0.9);
		tip(site, x, -146, 15, 46, "slate", 0.7);
	}
	block(site, 14, -84, 18, 74, "stone", 0.9);
	cupola(site, 14, -158, 20, 19, "copper", 0.7);
	tip(site, 14, -175, 9, 30, "copper", 0.7);
}

/** Prague: the old stone bridge, with a tower at its end. */
function karlsbruecke(site: Site): void {
	site.box(-180, 0, 360, 24, "stone", 0.8);
	site.arches(-176, 4, 352, 22, 9);
	for (let n = 0; n < 9; n++) block(site, -156 + n * 40, -24, 4, 11, "slate", 0.6);
	block(site, 196, 0, 32, 82, "stone", 0.9);
	site.arches(184, 0, 24, 32, 1);
	tip(site, 196, -82, 32, 44, "slate", 0.5);
	mirrored((side) => tip(site, 196 + side * 14, -78, 7, 24, "slate", 0.5));
}

/** Rome: the great dome over its colonnade. */
function peter(site: Site): void {
	site.box(-86, 0, 172, 46, "stone", 0.9);
	for (let n = 0; n < 12; n++) block(site, -77 + n * 14, -4, 4, 34, "pale", 1);
	site.form([-26, -46, 0, -57, 26, -46], "pale", 0.3, 0.9);
	mirrored((side) => {
		block(site, side * 56, -46, 20, 12, "stone", 0.9);
		cupola(site, side * 56, -58, 22, 18, "slate", 0.7);
	});
	block(site, 0, -46, 68, 28, "stone", 0.9);
	site.arches(-32, -48, 64, 22, 8);
	cupola(site, 0, -74, 72, 62, "slate", 0.8);
	for (const x of [-20, 0, 20]) stroke(site, "pale", 1.2, [x * 1.5, -78, x * 1.1, -112, x * 0.3, -135], 0.8);
	block(site, 0, -134, 13, 15, "pale", 1);
	tip(site, 0, -149, 11, 16, "slate", 0.8);
}

/** Rome: the arena, half of it higher than the rest. */
function colosseum(site: Site): void {
	site.form([-84, 0, -84, -72, 24, -72, 36, -52, 58, -52, 66, -38, 84, -36, 84, 0], "stone", 0.35, 0.9);
	for (let row = 0; row < 3; row++) {
		const right = [82, 62, 30][row]!;
		site.arches(-82, -4 - row * 18, right + 82, 14, Math.round((right + 82) / 11));
	}
	site.windows(-80, -58, 100, 11, 10, 1, [0.25, 0.4]);
}

/** Istanbul: a mosque with its domes in steps, and slender towers. */
function mosque(site: Site, towers: readonly number[], isRed = false): void {
	const wall = isRed ? "brick" : "stone";
	site.box(-72, 0, 144, 34, wall, 0.8);
	site.arches(-68, -2, 136, 22, 10);
	mirrored((side) => {
		cupola(site, side * 52, -34, 36, 18, "slate", 0.6);
		cupola(site, side * 30, -46, 40, 22, "slate", 0.6);
		block(site, side * 31, -34, 38, 13, wall, 0.8);
	});
	block(site, 0, -34, 60, 32, wall, 0.8);
	site.arches(-27, -52, 54, 11, 9);
	cupola(site, 0, -66, 62, 36, "slate", 0.7);
	stroke(site, "gold", 1.4, [0, -101, 0, -112], 0.9);
	for (const x of towers) {
		block(site, x, 0, 6, 118, "pale", 0.9);
		for (const y of [-62, -92]) block(site, x, y, 10, 4, "pale", 1);
		tip(site, x, -118, 7, 28, "slate", 0.8);
	}
}

/** Istanbul: a round tower with a pointed roof. */
function galata(site: Site): void {
	block(site, 0, 0, 36, 72, "stone", 0.9);
	site.windows(-16, -14, 32, 46, 4, 4, [0.25, 0.4]);
	block(site, 0, -72, 40, 6, "stone", 1);
	block(site, 0, -78, 32, 14, "stone", 0.9);
	site.arches(-15, -78, 30, 11, 5);
	tip(site, 0, -92, 36, 42, "slate", 0.6);
	stroke(site, "gold", 1.2, [0, -133, 0, -143], 0.8);
}

/** New York: the stone bridge with its cables. */
function brooklynBridge(site: Site): void {
	const towers = [-108, 108] as const;
	const cable = (from: number, to: number, high: number, low: number) => {
		const points: number[] = [];
		for (let n = 0; n <= 20; n++) {
			const share = n / 20;
			points.push(from + (to - from) * share, -(low + (high - low) * (share * 2 - 1) ** 2));
		}
		stroke(site, "stone", 2.6, points, 1);
		for (let n = 1; n < 20; n++)
			stroke(site, "stone", 0.9, [points[n * 2]!, points[n * 2 + 1]!, points[n * 2]!, -26], 0.8);
	};
	cable(-108, 108, 104, 32);
	mirrored((side) => {
		const points: number[] = [];
		for (let n = 0; n <= 14; n++) points.push(side * (108 + n * 12), -(26 + 78 * (1 - n / 14) ** 1.8));
		stroke(site, "stone", 2.6, points, 1);
		for (let n = 1; n < 14; n++)
			stroke(site, "stone", 0.9, [points[n * 2]!, points[n * 2 + 1]!, points[n * 2]!, -26], 0.8);
	});
	site.box(-290, -21, 580, 7, "brick", 0.9);
	for (const x of towers) {
		block(site, x, 0, 34, 106, "stone", 0.9);
		block(site, x, -106, 40, 5, "stone", 0.9);
		// Two pointed openings.
		mirrored((side) =>
			site.form(
				[
					x + side * 7 - 4.5,
					-28,
					x + side * 7 - 4.5,
					-74,
					x + side * 7,
					-84,
					x + side * 7 + 4.5,
					-74,
					x + side * 7 + 4.5,
					-28,
				],
				"slate",
				1,
			),
		);
	}
}

/** New York: the lady with the torch, on her island. */
function liberty(site: Site): void {
	site.form([-52, 0, -44, -9, 44, -9, 52, 0], "leaf", 0.6);
	site.form([-22, -9, -15, -24, 15, -24, 22, -9], "stone", 0.4, 0.8);
	block(site, 0, -24, 19, 26, "stone", 0.9);
	site.form([-9, -50, -6, -80, -4, -90, 5, -90, 7, -78, 9, -50], "copper", 0.3, 1);
	site.form([4, -86, 10, -108, 13, -107, 8, -84], "copper", 0.3, 1);
	cupola(site, 0.5, -89, 8, 10, "copper", 1);
	for (let n = 0; n < 5; n++) stroke(site, "copper", 0.9, [0.5, -96, 0.5 + (n - 2) * 3.4, -104 + Math.abs(n - 2)], 1);
	site.form([8, -108, 15, -108, 11.5, -118], "gold", 0, 1);
}

/** San Francisco: the red bridge. */
function goldenGate(site: Site): void {
	const cable = (from: number, to: number) => {
		const points: number[] = [];
		for (let n = 0; n <= 24; n++) points.push(from + ((to - from) * n) / 24, -(38 + 116 * ((n / 24) * 2 - 1) ** 2));
		stroke(site, "tile", 2.4, points, 0.8);
		for (let n = 1; n < 24; n++)
			stroke(site, "tile", 0.7, [points[n * 2]!, points[n * 2 + 1]!, points[n * 2]!, -32], 0.5);
	};
	cable(-150, 150);
	cable(-420, -150);
	cable(150, 420);
	site.box(-430, -28, 860, 6, "tile", 0.8);
	for (const x of [-150, 150]) {
		mirrored((side) => {
			block(site, x + side * 9, 0, 6, 156, "tile", 0.9);
		});
		for (const y of [-44, -76, -106, -134, -150]) block(site, x, y, 20, 6, "tile", 0.9);
		site.beacon(x, -160);
	}
}

/** Sydney: the arch over the harbour. */
function harbourBridge(site: Site): void {
	const [low, high]: [number[], number[]] = [[], []];
	for (let n = 0; n <= 28; n++) {
		const x = -160 + (320 * n) / 28;
		const share = 1 - (x / 160) ** 2;
		low.push(x, -(12 + 92 * share));
		high.push(x, -(46 + 78 * share));
	}
	stroke(site, "steel", 4, low, 1);
	stroke(site, "steel", 3.4, high, 1);
	for (let n = 0; n <= 28; n++) {
		stroke(site, "steel", 1.5, [low[n * 2]!, low[n * 2 + 1]!, high[n * 2]!, high[n * 2 + 1]!], 0.9);
		if (n < 28) stroke(site, "steel", 1.2, [low[n * 2]!, low[n * 2 + 1]!, high[n * 2 + 2]!, high[n * 2 + 3]!], 0.8);
		if (-low[n * 2 + 1]! > 36) stroke(site, "steel", 1.2, [low[n * 2]!, low[n * 2 + 1]!, low[n * 2]!, -34], 0.8);
	}
	site.box(-270, -29, 540, 8, "steel", 1);
	mirrored((side) => {
		for (const x of [164, 184]) block(site, side * x, 0, 14, 62, "stone", 0.9);
	});
	site.beacon(0, -128);
}

/** Cairo: the three at the edge of the desert. */
function pyramids(site: Site): void {
	for (const [x, wide, tall] of [
		[-120, 170, 104],
		[60, 190, 118],
		[200, 90, 54],
	] as const) {
		const isLeft = site.light.from < 0;
		const edge = x + wide * (isLeft ? 0.16 : -0.16);
		site.form([x - wide / 2, 0, x, -tall, edge, 0], "stone", isLeft ? 0.1 : 0.8, 0.5);
		site.form([edge, 0, x, -tall, x + wide / 2, 0], "stone", isLeft ? 0.8 : 0.1, 0.5);
	}
}

/** Budapest: the long front with its spires and the dome in the middle. */
function orszaghaz(site: Site): void {
	site.box(-160, 0, 320, 40, "pale", 0.9);
	site.windows(-156, -4, 312, 32, 48, 3, [0.4, 0.62]);
	for (let n = 0; n <= 20; n++) tip(site, -160 + n * 16, -38, 4, 18, "pale", 0.9);
	site.form([-158, -40, -146, -56, 146, -56, 158, -40], "tile", 0.4, 0.4);
	mirrored((side) => {
		for (const x of [36, 98]) {
			block(site, side * x, 0, 13, 72, "pale", 1);
			tip(site, side * x, -72, 14, 38, "tile", 0.7);
		}
	});
	block(site, 0, 0, 52, 72, "pale", 1);
	site.arches(-23, -40, 46, 28, 5);
	mirrored((side) => tip(site, side * 24, -70, 6, 26, "pale", 1));
	cupola(site, 0, -72, 48, 48, "tile", 0.8);
	tip(site, 0, -116, 13, 48, "pale", 1);
}

/** By `keyOf` of the city. */
export const LANDMARKS: Readonly<Record<string, readonly Landmark[]>> = {
	"Vienna, AT": [
		{ at: 20, room: 120, row: 1, paint: stephansdom },
		{ at: -250, room: 86, row: 2, paint: karlskirche },
		{ at: 330, room: 72, row: 2, paint: wheelStand, turn: wheel },
		{ at: 490, room: 24, row: 0, paint: donauturm },
	],
	"Berlin, DE": [
		{ at: 40, room: 98, row: 2, paint: gate },
		{ at: 330, room: 74, row: 1, paint: (site) => cathedral(site) },
		{ at: -230, room: 30, row: 1, paint: victory },
	],
	"Paris, FR": [
		{ at: 120, room: 70, row: 1, paint: eiffel },
		{ at: -200, room: 110, row: 2, paint: notreDame },
		{ at: 410, room: 150, row: 0, paint: sacreCoeur },
	],
	"London, GB": [
		{ at: -190, room: 200, row: 2, paint: parliament },
		{ at: 200, room: 60, row: 1, paint: (site) => cathedral(site, "slate") },
		{ at: 420, room: 160, row: 2, paint: towerBridge },
	],
	"Prague, CZ": [
		{ at: 60, room: 240, row: 0, paint: hradschin },
		{ at: 40, room: 220, row: 2, paint: karlsbruecke },
	],
	"Rome, IT": [
		{ at: 60, room: 96, row: 1, paint: peter },
		{ at: -270, room: 92, row: 2, paint: colosseum },
	],
	"Istanbul, TR": [
		{ at: 40, room: 110, row: 1, paint: (site) => mosque(site, [-98, -82, 82, 98]) },
		{ at: 330, room: 100, row: 2, paint: (site) => mosque(site, [-86, 86], true) },
		{ at: -270, room: 26, row: 1, paint: galata },
	],
	"New York, US": [
		{ at: 130, room: 300, row: 2, paint: brooklynBridge },
		{ at: -330, room: 60, row: 2, paint: liberty },
	],
	"San Francisco, US": [{ at: 90, room: 430, row: 2, paint: goldenGate }],
	"Sydney, AU": [{ at: 90, room: 280, row: 2, paint: harbourBridge }],
	"Cairo, EG": [
		{ at: 140, room: 260, row: 0, paint: pyramids },
		{ at: -190, room: 100, row: 1, paint: (site) => mosque(site, [-88, 88]) },
	],
	"Budapest, HU": [{ at: 60, room: 176, row: 2, paint: orszaghaz }],
};
