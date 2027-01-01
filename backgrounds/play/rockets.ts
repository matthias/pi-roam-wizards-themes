// The last minute of the year: rockets go up to where the mouse clicks, or as space lets them. Each lantern that one of
// them bursts beside goes off as well, and with it those beside it. Twelve are the twelve strokes of midnight, and then
// everything goes up at once.

import { alpha } from "../../kit/tokens.ts";
import { type Burst, drawBurst, drawRocket, flashOf, KINDS, type Kind, lastsOf, upTo } from "../scenes/fireworks.ts";
import { blend, disc, eased, glow, type Pen, TURN } from "../scenes/kit.ts";
import { yearOf } from "../seasons/newyear.ts";
import { chance, type Held, type Play, type Pointer, type Stage, sift, wayOf } from "./stage.ts";

const STROKES = 12;
const LANTERNS = 9;
/** Seconds a rocket takes across the whole height. */
const FLIES = 0.95;
/** Pixels a second of one that space lets fly. */
const SPEED = 620;
/** How far from the middle of a burst a lantern still goes off, as a share of its size. */
const REACH = 0.95;
/** Seconds of the finale, and when the year is written. */
const FINALE = 11;
const WRITES = 2.2;

type Rocket = {
	readonly fromX: number;
	readonly fromY: number;
	readonly burst: Burst;
	readonly lasts: number;
	age: number;
	/** The share of its way at which it bursts. */
	until: number;
	isHeld: boolean;
};
type Lantern = { x: number; y: number; readonly own: number; readonly rise: number; lit?: number };

export function rockets(year = yearOf(new Date())): Play {
	const flying: Rocket[] = [];
	const bursts: { readonly burst: Burst; age: number }[] = [];
	const lanterns: Lantern[] = [];
	const held: Held = { left: false, right: false, space: false };
	let [width, height] = [0, 0];
	let colors: readonly string[] = [];
	let gold = "";
	let time = 0;
	let strokes = 0;
	let angle = 0;
	let struck = -9;
	let finale: number | undefined;
	let volley = 0;
	let isWritten = false;
	let isFirst = true;
	let isByKeys = false;
	let aim: Pointer | undefined;

	const start = () => ({ x: width / 2, y: height - 60 });
	const burstAt = (x: number, y: number, more: Partial<Burst> = {}): Burst => {
		const kind: Kind = more.kind ?? KINDS[Math.floor(Math.random() * KINDS.length)]!;
		const isGold = kind === "willow" || kind === "palm";
		return {
			x,
			y,
			size: chance(105, 150) * (kind === "heart" ? 0.75 : 1),
			kind,
			color: isGold ? gold : colors[Math.floor(Math.random() * colors.length)]!,
			other: colors[Math.floor(Math.random() * colors.length)]!,
			seed: Math.floor(Math.random() * 99_999),
			...more,
		};
	};
	const launch = (burst: Burst, from = start(), isHeld = false) => {
		const lasts = isHeld
			? Math.hypot(burst.x - from.x, burst.y - from.y) / SPEED
			: Math.max(0.3, FLIES * Math.sqrt(Math.abs(from.y - burst.y) / height));
		flying.push({ fromX: from.x, fromY: from.y, burst, lasts, age: 0, until: 1, isHeld });
	};
	/** What is typed to get here is the first thing in the sky. */
	const next = (x: number, y: number): Burst => {
		const isGreeting = isFirst;
		isFirst = false;
		return isGreeting ? burstAt(x, y, signOf("π", 74, gold, colors[0]!)) : burstAt(x, y);
	};
	const explode = (burst: Burst) => bursts.push({ burst, age: 0 });
	const lantern = (y = height + 30): Lantern => ({
		x: chance(width * 0.06, width * 0.94),
		y,
		own: Math.random() * 99,
		rise: chance(13, 24),
	});
	/** Where one that space lets fly ends, if it is held until then. */
	const top = () => {
		const from = start();
		const far = Math.min(
			(from.y - 60) / Math.cos(angle),
			(width / 2 - 30) / Math.max(0.01, Math.abs(Math.sin(angle))),
		);
		return { x: from.x + Math.sin(angle) * far, y: from.y - Math.cos(angle) * far };
	};
	/** Lets those burst that space holds, but not in the face of who lets them fly. */
	const letBurst = () => {
		for (const rocket of flying) {
			if (rocket.isHeld) rocket.until = Math.max(0.25, rocket.age / rocket.lasts);
			rocket.isHeld = false;
		}
	};

	const celebrate = (seconds: number) => {
		if (finale === undefined) return;
		finale += seconds;
		volley -= seconds;
		if (volley <= 0 && finale < FINALE - 3) {
			const x = chance(0.08, 0.92) * width;
			launch(burstAt(x, chance(0.12, 0.5) * height), { x: x + chance(-60, 60), y: height + 10 });
			volley = finale > WRITES - 0.4 && finale < WRITES + 2.4 ? 0.5 : 0.17;
		}
		if (!isWritten && finale > WRITES) {
			isWritten = true;
			const size = Math.min(width * 0.36, 460);
			explode(burstAt(width / 2, height * 0.34, signOf(String(year), size, gold, colors[0]!)));
		}
		if (finale > FINALE) {
			finale = undefined;
			strokes = 0;
		}
	};

	return {
		move(to) {
			aim = to;
			isByKeys = false;
		},
		press(x, y) {
			isByKeys = false;
			if (flying.length < 14) launch(next(x, Math.min(y, height - 90)));
		},
		key(key, isDown) {
			held[key] = isDown;
			isByKeys = true;
			if (key !== "space") return;
			if (!isDown) letBurst();
			else if (flying.length < 14) {
				const { x, y } = top();
				launch(next(x, y), start(), true);
			}
		},
		step(seconds, stage) {
			const { palette } = stage;
			const isNew = width === 0;
			({ width, height } = stage);
			gold = palette.warm;
			colors = [palette.inks[0], palette.inks[1], palette.warm, blend(palette.inks[0], palette.warm, 0.5)];
			if (isNew) for (let n = 0; n < LANTERNS - 2; n++) lanterns.push(lantern(chance(height * 0.2, height * 0.8)));
			time += seconds;
			angle = Math.max(-1.05, Math.min(1.05, angle + wayOf(held) * seconds * 1.5));
			for (const rocket of flying) rocket.age += seconds;
			sift(flying, ({ fromX, fromY, age, lasts, until, burst }) => {
				if (age < lasts * until) return true;
				const [x, y] = upTo(fromX, fromY, burst.x, burst.y, Math.min(1, age / lasts), burst.seed);
				explode({ ...burst, x, y });
				return false;
			});
			for (const one of bursts) {
				one.age += seconds;
				const { burst, age } = one;
				if (age > 0.6 || finale !== undefined) continue;
				const reach = burst.size * REACH * (1 - Math.exp(-6 * age));
				for (const each of lanterns)
					if (each.lit === undefined && Math.hypot(each.x - burst.x, each.y - burst.y) < reach) each.lit = 0;
			}
			sift(bursts, ({ burst, age }) => age < lastsOf(burst.kind));
			for (const one of lanterns) {
				one.y -= one.rise * seconds * (finale === undefined ? 1 : 3);
				one.x += Math.sin(time * 0.5 + one.own) * 7 * seconds;
				if (one.lit !== undefined) one.lit += seconds;
			}
			sift(lanterns, ({ x, y, lit = 0 }) => {
				// A moment later than the one that lit it, so that one sees it go on.
				if (lit > 0.16) {
					explode(burstAt(x, y, { size: chance(100, 135) }));
					if (finale === undefined) {
						strokes++;
						struck = time;
						if (strokes >= STROKES) {
							finale = 0;
							isWritten = false;
							volley = 0.8;
						}
					}
					return false;
				}
				return y > -40;
			});
			if (finale === undefined && lanterns.length < LANTERNS && Math.random() < seconds * 1.3)
				lanterns.push(lantern());
			celebrate(seconds);
		},
		draw(pen, stage) {
			for (const { burst, age } of bursts) {
				const flash = flashOf(burst, age);
				if (flash > 0) glow(pen, burst.x, burst.y, burst.size * 1.7, burst.color, flash * 0.16);
			}
			for (const one of lanterns) drawLantern(pen, one, stage, time);
			launcher(pen, stage);
			for (const { fromX, fromY, burst, age, lasts } of flying)
				drawRocket(pen, { x: fromX, y: fromY }, burst, age / lasts, gold, 2.2);
			for (const { burst, age } of bursts) drawBurst(pen, burst, age, 2);
			clock(pen, stage);
		},
	};

	/** A bottle in the snow; with the keys, a dotted line shows where it points. */
	function launcher(pen: Pen, { palette }: Stage): void {
		const { x, y } = start();
		const to =
			isByKeys || !aim ? angle : Math.max(-1.05, Math.min(1.05, Math.atan2(aim.x - x, Math.max(40, y - aim.y))));
		if (isByKeys) {
			pen.fillStyle = alpha(gold, 0.8);
			const end = top();
			for (let n = 1; n < 22; n++) {
				const share = 0.06 + (n / 22) * 0.94;
				disc(pen, ...upTo(x, y, end.x, end.y, share), 2.6 - share);
			}
		}
		const glass = blend(palette.inks[1], palette.deep, 0.45);
		pen.save();
		pen.translate(x, y + 50);
		pen.rotate(to * 0.6);
		pen.fillStyle = glass;
		pen.beginPath();
		pen.moveTo(-4, -52);
		pen.lineTo(4, -52);
		pen.bezierCurveTo(4, -38, 10, -38, 10, -27);
		pen.lineTo(10, 4);
		pen.lineTo(-10, 4);
		pen.lineTo(-10, -27);
		pen.bezierCurveTo(-10, -38, -4, -38, -4, -52);
		pen.fill();
		pen.fillStyle = gold;
		pen.fillRect(-4.6, -53, 9.2, 5);
		pen.fillStyle = alpha(palette.shine, 0.5);
		pen.fillRect(-7, -26, 2.2, 22);
		pen.restore();
	}

	/** Its hands go to twelve with every lantern. */
	function clock(pen: Pen, { palette }: Stage): void {
		const { isDark, deep, shine, inks } = palette;
		const size = 34;
		const beat = 1 + 0.12 * (1 - eased(time - struck, 0, 0.35));
		pen.save();
		pen.translate(width - size - 28, size + 28);
		pen.scale(beat, beat);
		glow(pen, 0, 0, size * 2, gold, 0.25 + 0.3 * (1 - eased(time - struck, 0, 0.6)));
		pen.fillStyle = gold;
		disc(pen, 0, 0, size);
		pen.fillStyle = isDark ? deep : shine;
		disc(pen, 0, 0, size - 3);
		const ink = isDark ? shine : deep;
		for (let n = 1; n <= STROKES; n++) {
			const way = (n / STROKES) * TURN - Math.PI / 2;
			const isOn = n <= strokes || finale !== undefined;
			pen.fillStyle = isOn ? gold : alpha(ink, 0.45);
			disc(pen, Math.cos(way) * (size - 9), Math.sin(way) * (size - 9), isOn ? 3 : 1.6);
		}
		const hand = (way: number, long: number, thick: number, color: string) => {
			pen.strokeStyle = color;
			pen.lineWidth = thick;
			pen.lineCap = "round";
			pen.beginPath();
			pen.moveTo(0, 0);
			pen.lineTo(Math.sin(way) * long, -Math.cos(way) * long);
			pen.stroke();
		};
		const left = finale === undefined ? 1 - strokes / STROKES : 0;
		hand(-0.09 * left, 12, 3, ink);
		hand(-(left * TURN), 19, 2, inks[0]);
		pen.fillStyle = ink;
		disc(pen, 0, 0, 2.4);
		pen.restore();
	}
}

/** A paper lantern with a flame in it. */
function drawLantern(pen: Pen, { x, y, own, lit }: Lantern, { palette }: Stage, time: number): void {
	const { warm, inks, shine, isDark } = palette;
	const flame = 0.8 + 0.2 * Math.sin(time * 7 + own) * Math.sin(time * 3.1 + own * 2);
	const swell = 1 + (lit ?? 0) * 2.4;
	pen.save();
	pen.translate(x, y);
	pen.rotate(Math.sin(time * 0.8 + own) * 0.09);
	pen.scale(swell, swell);
	glow(pen, 0, 2, 46, warm, 0.36 * flame);
	const paper = pen.createLinearGradient(0, -20, 0, 16);
	paper.addColorStop(0, blend(inks[0], warm, 0.35));
	paper.addColorStop(0.55, blend(inks[0], warm, 0.78));
	paper.addColorStop(1, isDark ? warm : blend(warm, shine, 0.4));
	pen.fillStyle = paper;
	pen.beginPath();
	pen.moveTo(-9, 16);
	pen.bezierCurveTo(-13, 4, -17, -6, -13, -14);
	pen.quadraticCurveTo(0, -25, 13, -14);
	pen.bezierCurveTo(17, -6, 13, 4, 9, 16);
	pen.closePath();
	pen.fill();
	pen.strokeStyle = alpha(blend(inks[0], palette.deep, 0.3), 0.5);
	pen.lineWidth = 0.9;
	pen.beginPath();
	for (const side of [-1, 1]) {
		pen.moveTo(side * 3.4, 16);
		pen.quadraticCurveTo(side * 6.4, -6, side * 4, -19);
	}
	pen.moveTo(-9, 16);
	pen.lineTo(9, 16);
	pen.stroke();
	pen.fillStyle = alpha(isDark ? warm : shine, flame);
	pen.beginPath();
	pen.ellipse(0, 11, 2.6, 5 * flame, 0, 0, TURN);
	pen.fill();
	pen.restore();
}

const signs = new Map<string, readonly number[]>();
function signOf(text: string, size: number, color: string, other: string): Partial<Burst> {
	const known = signs.get(text) ?? pointsOf(text);
	signs.set(text, known);
	return known.length > 0 ? { kind: "sign", sign: known, size, color, other } : { kind: "heart", size, color, other };
}

/** Places along the lines of a text, from -1 to 1 across. */
function pointsOf(text: string): readonly number[] {
	if (typeof document === "undefined") return [];
	const canvas = document.createElement("canvas");
	const pen = canvas.getContext("2d", { willReadFrequently: true })!;
	const font = "700 100px ui-rounded, system-ui, sans-serif";
	pen.font = font;
	const wide = Math.ceil(pen.measureText(text).width);
	canvas.width = wide + 20;
	canvas.height = 140;
	pen.font = font;
	pen.fillText(text, 10, 105);
	const { data } = pen.getImageData(0, 0, canvas.width, canvas.height);
	const isInk = (x: number, y: number) => (data[(y * canvas.width + x) * 4 + 3] ?? 0) > 128;
	const points: number[] = [];
	const near = 5;
	for (let y = 1; y < canvas.height - 1; y++)
		for (let x = 1; x < canvas.width - 1; x++) {
			// Only the outline, and no two too close to each other.
			if (!isInk(x, y) || (isInk(x - 1, y) && isInk(x + 1, y) && isInk(x, y - 1) && isInk(x, y + 1))) continue;
			let isFree = true;
			for (let at = 0; at < points.length && isFree; at += 2)
				isFree = Math.hypot(points[at]! - x, points[at + 1]! - y) >= near;
			if (isFree) points.push(x, y);
		}
	const half = Math.max(wide, 60) / 2;
	return points.map((at, n) => (n % 2 === 0 ? (at - canvas.width / 2) / half : (at - 70) / half));
}
