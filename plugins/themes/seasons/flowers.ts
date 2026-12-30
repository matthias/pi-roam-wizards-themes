// A strip of meadow on the field: grass and flowers that bend away from the mouse, a bee and two butterflies.

import { chance } from "../play/stage.ts";
import { eased, type Pen, random, TURN } from "../scenes/kit.ts";
import { edgeAt, type Field, keeper, lay, oval, type Picture, type Pointer, pictureOf, type Show } from "./kit.ts";

const HEAD = 112;
/** Pixels between two places that bend. */
const STEP = 8;

const DARK_GREENS = ["#2f5426", "#3f6d2f", "#56873a", "#71a24a", "#8fbc5e"] as const;
const LIGHT_GREENS = ["#3c6f2e", "#4d873a", "#639f45", "#7cb455", "#96c968"] as const;

type Kind = "daisy" | "pink" | "yellow" | "lilac";
type Plant = {
	readonly kind: Kind;
	readonly x: number;
	readonly high: number;
	readonly lean: number;
	readonly size: number;
	readonly turn: number;
};
type Flyer = {
	readonly kind: "bee" | "white" | "orange";
	x: number;
	y: number;
	across: number;
	down: number;
	to: Plant | undefined;
	/** Seconds until it goes on. */
	rest: number;
	facing: number;
};

export function flowers(field: Field): Show {
	const { width, radius, isDark } = field;
	const greens = isDark ? DARK_GREENS : LIGHT_GREENS;
	/** The two clumps where it grows high, and between them low. */
	const [left, right] = [width * 0.2, width * 0.8];
	const spread = Math.min(110, width * 0.17);
	const lush = (x: number) =>
		Math.max(Math.exp(-(((x - left) / spread) ** 2)), Math.exp(-(((x - right) / (spread * 1.15)) ** 2)));
	const inside = (x: number) => eased(Math.min(x, width - x), radius * 0.3, radius * 0.3 + 14);

	const blades = Array.from({ length: Math.round(width / 1.35) }, (_, n) => {
		const x = radius * 0.3 + random(3, n) * (width - radius * 0.6);
		return {
			x,
			high: (5 + random(3, n, 1) * 7 + lush(x) * random(3, n, 2) * 23) * (0.45 + 0.55 * inside(x)),
			lean: (random(3, n, 3) - 0.5) * 9,
			green: Math.floor(random(3, n, 4) * greens.length),
		};
	});
	/** Small leaves over the edge, so that it doesn't start with a line. */
	const moss = Array.from({ length: Math.round(width / 2.4) }, (_, n) => {
		const x = radius * 0.4 + random(4, n) * (width - radius * 0.8);
		return {
			x,
			y: edgeAt(field, x) - 2.5 + random(4, n, 1) * (4 + lush(x) * 3),
			long: 1.6 + random(4, n, 2) * 2.2,
			turn: random(4, n, 3) * Math.PI,
			green: Math.floor(random(4, n, 4) * 4),
		};
	});
	/** Not on the left, where the text starts. */
	const vines = [0.7, 0.765, 0.84, 0.885, 0.93].map((share, n) => ({
		x: width * share,
		long: 9 + random(6, n) * 15,
		lean: (random(6, n, 1) - 0.5) * 12,
	}));
	const plant = (kind: Kind, middle: number, away: number, high: number, n: number): Plant => ({
		kind,
		x: middle + away * spread,
		high: high * (0.92 + random(8, n) * 0.16),
		lean: away * 9 + (random(8, n, 1) - 0.5) * 8,
		size: 0.86 + random(8, n, 2) * 0.3,
		turn: random(8, n, 3) * TURN,
	});
	const plants = (
		[
			["lilac", left, -0.95, 20],
			["lilac", left, -0.72, 26],
			["daisy", left, -0.34, 36],
			["daisy", left, -0.12, 50],
			["daisy", left, 0.1, 58],
			["daisy", left, 0.3, 45],
			["pink", left, 0.55, 24],
			["yellow", left, 0.8, 28],
			["yellow", left, 0.98, 18],
			["daisy", width * 0.53, 0, 14],
			["pink", right, -1.1, 30],
			["pink", right, -0.8, 38],
			["pink", right, -0.62, 27],
			["yellow", right, -0.42, 22],
			["daisy", right, -0.16, 62],
			["daisy", right, 0.12, 50],
			["daisy", right, 0.36, 41],
			["yellow", right, 0.56, 31],
			["pink", right, 0.74, 24],
			["lilac", right, 0.94, 25],
		] as const
	)
		.map(([kind, middle, away, high], n) => plant(kind, middle, away, high, n))
		.filter(({ x }) => x > radius && x < width - radius);

	const bend = Array.from({ length: Math.ceil(width / STEP) + 1 }, () => ({ now: 0, speed: 0 }));
	const bentAt = (x: number) => bend[Math.min(bend.length - 1, Math.max(0, Math.round(x / STEP)))]!.now;
	const flyers: Flyer[] = (["bee", "white", "orange"] as const).map((kind, n) => ({
		kind,
		x: width * (0.35 + n * 0.15),
		y: -50 - n * 12,
		across: 0,
		down: 0,
		to: undefined,
		rest: 0,
		facing: 1,
	}));
	const pictures = keeper<Readonly<Record<Kind, Picture>>>();
	let time = 0;

	const headOf = ({ x, high, lean, turn }: Plant) => {
		const sway = Math.sin(time * 1.1 + x * 0.025 + turn * 0.2) * high * 0.035 + (bentAt(x) * high) / 34;
		return { x: x + lean + sway, y: edgeAt(field, x) - high + Math.abs(sway) * 0.3 };
	};

	return {
		step(seconds, _, pointer) {
			time += seconds;
			for (const [n, place] of bend.entries()) {
				const away = n * STEP - (pointer?.x ?? 0);
				const near = pointer && pointer.y > -70 && pointer.y < 12 ? Math.max(0, 1 - Math.abs(away) / 52) : 0;
				const push =
					near * (Math.sign(away || 1) * 13 + Math.max(-14, Math.min(14, (pointer?.across ?? 0) * 0.03)));
				place.speed += ((push - place.now) * 46 - place.speed * 6.5) * seconds;
				place.now += place.speed * seconds;
			}
			for (const flyer of flyers) fly(flyer, seconds, pointer);
		},
		draw(pen, _, scale) {
			const heads = pictures(String(scale), () => ({
				daisy: headPicture(scale, 17, 12, 6.8, 1.55, isDark ? "#fbfaf4" : "#ffffff", "#f2b632", isDark ? 0 : 0.45),
				pink: headPicture(scale, 10, 5, 3.4, 1.9, "#ee7f86", "#ffe0a3", 0),
				yellow: headPicture(scale, 10, 6, 3.2, 1.6, "#f2b83c", "#a8641d", 0),
				lilac: headPicture(scale, 7, 5, 2.1, 1.3, "#a894de", "#e9e0ff", 0),
			}));
			drawGrass(pen, 0);
			for (const one of plants) drawPlant(pen, one, heads[one.kind]);
			drawGrass(pen, 1);
			for (const { x, y, long, turn, green } of moss) {
				pen.fillStyle = greens[green]!;
				oval(pen, x, y, long, long * 0.5, turn);
			}
			for (const vine of vines) drawVine(pen, vine);
			for (const flyer of flyers) drawFlyer(pen, flyer);
		},
	};

	/** Half of the blades behind the flowers, half in front of them. */
	function drawGrass(pen: Pen, half: 0 | 1): void {
		pen.lineCap = "round";
		for (const [green, color] of greens.entries()) {
			pen.strokeStyle = color;
			pen.lineWidth = green < 2 ? 1.5 : 1.15;
			pen.beginPath();
			for (const [n, { x, high, lean, green: own }] of blades.entries()) {
				if (own !== green || n % 2 !== half) continue;
				const foot = edgeAt(field, x) + 1;
				const sway = Math.sin(time * 1.3 + x * 0.03) * high * 0.07 + (bentAt(x) * high) / 26;
				pen.moveTo(x, foot);
				pen.quadraticCurveTo(
					x + lean * 0.15,
					foot - high * 0.6,
					x + lean + sway,
					foot - high + Math.abs(sway) * 0.35,
				);
			}
			pen.stroke();
		}
	}

	function drawPlant(pen: Pen, one: Plant, head: Picture): void {
		const foot = edgeAt(field, one.x) + 1;
		const top = headOf(one);
		const [midX, midY] = [one.x + (top.x - one.x) * 0.2, foot - one.high * 0.55];
		pen.strokeStyle = greens[2];
		pen.lineWidth = one.kind === "daisy" ? 1.6 : 1.1;
		pen.beginPath();
		pen.moveTo(one.x, foot);
		pen.quadraticCurveTo(midX, midY, top.x, top.y);
		pen.stroke();
		const leaves = one.kind === "daisy" ? 3 : 2;
		for (let n = 0; n < leaves; n++) {
			const share = 0.28 + (n / leaves) * 0.52;
			const rest = 1 - share;
			const x = rest * rest * one.x + 2 * rest * share * midX + share * share * top.x;
			const y = rest * rest * foot + 2 * rest * share * midY + share * share * top.y;
			const side = n % 2 === 0 ? 1 : -1;
			const long = (one.kind === "daisy" ? 5.6 : 3.2) * (1 - share * 0.4);
			pen.fillStyle = greens[n % 2 === 0 ? 3 : 2];
			oval(pen, x + side * long * 0.85, y - long * 0.4, long, long * 0.36, side * -0.45);
		}
		if (one.kind === "lilac") {
			for (let n = 0; n < 5; n++) {
				const share = n / 5;
				const x = top.x + (midX - top.x) * share * 0.55 + (n % 2 === 0 ? 1.4 : -1.4);
				lay(pen, head, x, top.y + (midY - top.y) * share * 0.75, one.turn + n, 0.62 + share * 0.45);
			}
			return;
		}
		lay(pen, head, top.x, top.y, Math.sin(one.turn) * 0.3 + (top.x - one.x) * 0.01, one.size, 0.94);
	}

	function drawVine(pen: Pen, { x, long, lean }: (typeof vines)[number]): void {
		const swing = Math.sin(time * 0.8 + x) * 1.2 + bentAt(x) * 0.25;
		const top = edgeAt(field, x);
		pen.strokeStyle = greens[1];
		pen.lineWidth = 0.9;
		pen.beginPath();
		pen.moveTo(x, top);
		pen.quadraticCurveTo(x + lean * 0.7, top + long * 0.5, x + lean * 0.4 + swing, top + long);
		pen.stroke();
		for (let n = 1; n <= 5; n++) {
			const share = n / 5;
			const side = n % 2 === 0 ? 1 : -1;
			pen.fillStyle = greens[(n % 3) + 1]!;
			const on = x + lean * (1.4 * share * (1 - share) + 0.4 * share * share) + swing * share * share;
			oval(pen, on + side * 1.9, top + long * share, 2.3, 1.3, side * 0.6);
		}
	}

	function fly(flyer: Flyer, seconds: number, pointer: Pointer | undefined): void {
		const isBee = flyer.kind === "bee";
		const isScared = pointer !== undefined && Math.hypot(pointer.x - flyer.x, pointer.y - flyer.y) < 34;
		if (isScared) flyer.rest = 0;
		if (flyer.rest > 0 && flyer.to) {
			flyer.rest -= seconds;
			const seat = headOf(flyer.to);
			flyer.x = seat.x;
			flyer.y = seat.y - 4;
			if (flyer.rest <= 0) flyer.to = undefined;
			return;
		}
		const isTaken = (one: Plant) => flyers.some(({ to }) => to === one);
		if (flyer.to === undefined || isScared) {
			const free = plants.filter((one) => one.high > 22 && one !== flyer.to && !isTaken(one));
			flyer.to = free[Math.floor(Math.random() * free.length)];
		}
		const goal = flyer.to ? headOf(flyer.to) : { x: width / 2, y: -50 };
		const [away, below] = [goal.x - flyer.x, goal.y - 4 - flyer.y];
		const far = Math.hypot(away, below) || 1;
		const pace = isBee ? 74 : 46;
		// In an arc over the grass, and never straight.
		const lift = far > 40 ? -34 : 0;
		const wobble = isBee ? 34 : 52;
		const phase = time * (isBee ? 5.2 : 3.4) + flyer.facing;
		const wantAcross = (away / far) * Math.min(pace, far * 2) + Math.cos(phase * 0.7) * wobble * 0.5;
		const wantDown =
			(below / far) * Math.min(pace, far * 2) + lift + Math.sin(phase) * wobble * Math.min(1, far / 30);
		flyer.across += (wantAcross - flyer.across) * Math.min(1, seconds * 3.4);
		flyer.down += (wantDown - flyer.down) * Math.min(1, seconds * 3.4);
		if (isScared && pointer) {
			flyer.across += (flyer.x - pointer.x) * 14 * seconds;
			flyer.down -= 220 * seconds;
		}
		flyer.x += flyer.across * seconds;
		flyer.y = Math.min(-8, Math.max(-HEAD + 14, flyer.y + flyer.down * seconds));
		if (Math.abs(flyer.across) > 6) flyer.facing = Math.sign(flyer.across);
		if (far < 7) flyer.rest = isBee ? chance(1.2, 3) : chance(3, 7);
	}

	function drawFlyer(pen: Pen, { kind, x, y, across, facing, rest }: Flyer): void {
		pen.save();
		pen.translate(x, y);
		pen.scale(facing, 1);
		if (kind === "bee") {
			pen.rotate(Math.min(0.35, Math.abs(across) * 0.004));
			const beat = rest > 0 ? 0.4 : Math.sin(time * 70) * 0.5;
			pen.fillStyle = isDark ? "rgb(226 238 255 / 0.7)" : "rgb(150 180 215 / 0.6)";
			oval(pen, -0.6, -3.2, 3, 1.5, -1.1 + beat);
			oval(pen, 1, -3.2, 2.8, 1.4, -1.9 + beat);
			pen.fillStyle = "#f3b52f";
			oval(pen, 0, 0, 4.2, 2.7);
			pen.fillStyle = "#3a2613";
			oval(pen, 3.5, -0.2, 1.7, 1.7);
			pen.fillRect(-2.6, -2.1, 1.15, 4.2);
			pen.fillRect(-0.4, -2.6, 1.2, 5.2);
		} else {
			// Seen from the side: the wings open and close.
			const open = 0.25 + 0.75 * Math.abs(Math.sin(time * (rest > 0 ? 1.6 : 11)));
			pen.fillStyle = kind === "white" ? (isDark ? "#f1eee6" : "#a7b6d8") : "#e8923a";
			for (const side of [-1, 1]) {
				oval(pen, side * 2.7 * open, -1.9, 3.3 * open, 3.1, side * 0.5);
				oval(pen, side * 2 * open, 1.8, 2.3 * open, 2.1, side * -0.4);
			}
			pen.fillStyle = kind === "white" ? "#5a5148" : "#4a2712";
			oval(pen, 0, 0, 0.7, 3.2);
		}
		pen.restore();
	}
}

/** A flower from the front. `line`: how strongly its petals are drawn around, for white on a light page. */
function headPicture(
	scale: number,
	size: number,
	petals: number,
	long: number,
	wide: number,
	color: string,
	middle: string,
	line: number,
): Picture {
	return pictureOf(size, size, scale * 1.2, (pen) => {
		pen.translate(size / 2, size / 2);
		for (let n = 0; n < petals; n++) {
			pen.save();
			pen.rotate((n / petals) * TURN);
			pen.globalAlpha = n % 2 === 0 ? 1 : 0.88;
			pen.fillStyle = color;
			pen.beginPath();
			pen.ellipse(long * 0.58, 0, long * 0.52, wide * 0.8, 0, 0, TURN);
			pen.fill();
			if (line > 0) {
				pen.strokeStyle = `rgb(96 116 150 / ${line})`;
				pen.lineWidth = 0.5;
				pen.stroke();
			}
			pen.restore();
		}
		pen.fillStyle = middle;
		oval(pen, 0, 0, long * 0.34, long * 0.34);
		pen.fillStyle = "rgb(120 60 0 / 0.28)";
		oval(pen, 0.3, long * 0.12, long * 0.24, long * 0.16);
	});
}
