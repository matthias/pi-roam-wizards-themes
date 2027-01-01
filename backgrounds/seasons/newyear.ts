// New Year on the field: balloons with the year, a bottle and two glasses that clink, sparklers, small rockets, and
// confetti that stays lying until the mouse blows it away.

import { alpha } from "../../kit/tokens.ts";
import { chance, sift } from "../play/stage.ts";
import { type Burst, drawBurst, drawRocket, KINDS, lastsOf, sparkler } from "../scenes/fireworks.ts";
import { disc, eased, glow, type Pen, random, TURN } from "../scenes/kit.ts";
import {
	edgeAt,
	type Field,
	inField,
	keeper,
	lay,
	oval,
	type Picture,
	type Pointer,
	pictureOf,
	type Show,
} from "./kit.ts";

const PAPER = ["#f0467c", "#ffb52e", "#2fb8b0", "#7a6cf0", "#ff7a45", "#4aa8f0"] as const;
const GOLD = { light: "#ffe9a8", body: "#f2b63c", deep: "#b87414" } as const;

/** The year that begins, or has just begun. */
export const yearOf = (now: Date): number => now.getFullYear() + (now.getMonth() >= 6 ? 1 : 0);

type Piece = {
	x: number;
	y: number;
	across: number;
	down: number;
	turn: number;
	/** How it turns over, which makes it look narrow. */
	flip: number;
	spin: number;
	readonly size: number;
	readonly color: string;
	/** Seconds since it came to lie; none while it falls. */
	lies?: number;
};
type Balloon = { readonly sign: string; readonly home: number; x: number; y: number; across: number; down: number };
type Shot = { readonly burst: Burst; readonly from: number; age: number };

const MOST = 130;
const RISES = 0.7;
/** From the edge up to the middle of a balloon: above it are the buttons of the last message. */
const STRING = 31;
/** Seconds a sparkler burns, and until the next one. */
const BURNS = 34;
const PAUSE = 3;

export function newYear(field: Field, year = yearOf(new Date())): Show {
	const { width, isDark } = field;
	const isSmall = width < 460;
	const spread = isSmall ? 20 : 25;
	const balloons: Balloon[] = [...String(year)].map((sign, n) => {
		const home = 38 + n * spread;
		return { sign, home, x: home, y: -STRING, across: 0, down: 0 };
	});
	/** Where the glasses stand: beside the button Pi Roam has at the end of the edge. */
	const table = width - 66;
	const pieces: Piece[] = [];
	const shots: Shot[] = [];
	const sticks = isSmall ? [] : [width * 0.5 - 13, width * 0.5 + 13];
	const pictures = keeper<{ readonly digits: ReadonlyMap<string, Picture>; readonly bottle: Picture }>();
	let time = 0;
	let nextShot = 1.2;
	let nextPop = 0.5;
	let clink = -3;

	const pop = (x: number, y: number, lean: number, many: number) => {
		for (let n = 0; n < many && pieces.length < MOST; n++) {
			const way = -Math.PI / 2 + lean + chance(-0.5, 0.5);
			const fast = chance(70, 260);
			pieces.push(piece(x, y, Math.cos(way) * fast, Math.sin(way) * fast));
		}
	};
	const piece = (x: number, y: number, across: number, down: number): Piece => ({
		x,
		y,
		across,
		down,
		turn: Math.random() * TURN,
		flip: Math.random() * TURN,
		spin: chance(-7, 7),
		size: chance(2.4, 4),
		color: PAPER[Math.floor(Math.random() * PAPER.length)]!,
	});
	// Some of it lies there already.
	for (let n = 0; n < width / 22; n++) {
		const x = chance(8, width - 8);
		pieces.push({ ...piece(x, edgeAt(field, x) - 1, 0, 0), lies: chance(0, 12) });
	}

	const confetti = (seconds: number, pointer: Pointer | undefined) => {
		const wind = pointer ? Math.min(420, Math.hypot(pointer.across, pointer.down)) : 0;
		for (const one of pieces) {
			if (pointer && wind > 60) {
				const [dx, dy] = [one.x - pointer.x, one.y - pointer.y];
				const near = 1 - Math.hypot(dx, dy) / 46;
				if (near > 0) {
					one.across += (pointer.across * 0.5 + dx * 3) * near * seconds * 9;
					one.down -= wind * near * seconds * 6;
					one.lies = undefined;
				}
			}
			if (one.lies !== undefined) {
				one.lies += seconds;
				continue;
			}
			one.down += 190 * seconds;
			// Paper falls slowly, and swings.
			one.across += (Math.sin(one.flip) * 60 - one.across * 1.6) * seconds;
			if (one.down > 34) one.down += (34 - one.down) * Math.min(1, 7 * seconds);
			one.turn += one.spin * seconds;
			one.flip += (3 + Math.abs(one.spin)) * seconds;
			const before = one.y;
			one.x += one.across * seconds;
			one.y += one.down * seconds;
			const edge = one.x > 2 && one.x < width - 2 ? edgeAt(field, one.x) - 1 : Number.POSITIVE_INFINITY;
			if (one.down > 0 && before <= edge + 1 && one.y >= edge) {
				one.y = edge - Math.random() * 1.4;
				one.across = one.down = one.lies = 0;
			}
		}
		sift(pieces, ({ y, lies }) => y < 40 && (lies ?? 0) < 26);
	};

	const float = (seconds: number, pointer: Pointer | undefined) => {
		balloons.forEach((one, n) => {
			const restX = one.home + Math.sin(time * 0.7 + n * 1.3) * 1.8;
			const restY = -STRING - (n % 2) * 5 + Math.sin(time * 1.1 + n * 2) * 2;
			one.across += (restX - one.x) * 16 * seconds;
			one.down += (restY - one.y) * 16 * seconds;
			if (pointer) {
				const [dx, dy] = [one.x - pointer.x, one.y - pointer.y];
				const far = Math.max(1, Math.hypot(dx, dy));
				if (far < 32) {
					one.across += ((dx / far) * (32 - far) * 50 + pointer.across) * seconds * 1.6;
					one.down += (dy / far) * (32 - far) * 50 * seconds * 1.6;
				}
			}
			// They push each other, and come to rest slowly.
			const beside = balloons[n + 1];
			if (beside && beside.x - one.x < spread * 0.86) {
				const push = (spread * 0.86 - (beside.x - one.x)) * 40 * seconds;
				one.across -= push;
				beside.across += push;
			}
			const calm = Math.exp(-1.9 * seconds);
			one.across *= calm;
			one.down *= calm;
			one.x += one.across * seconds;
			one.y = Math.min(-18, Math.max(-96, one.y + one.down * seconds));
		});
	};

	return {
		step(seconds, _field, pointer) {
			time += seconds;
			confetti(seconds, pointer);
			float(seconds, pointer);
			nextPop -= seconds;
			if (nextPop <= 0) {
				const isLeft = Math.random() < 0.5;
				pop(isLeft ? 8 : width - 8, 2, isLeft ? 0.5 : -0.5, 26);
				nextPop = chance(9, 15);
			}
			const isNear = pointer !== undefined && Math.abs(pointer.x - table) < 34 && pointer.y < 4 && pointer.y > -56;
			if (time - clink > (isNear ? 1.6 : 9)) {
				clink = time;
			}
			nextShot -= seconds;
			if (nextShot <= 0) {
				const isAimed = pointer !== undefined && pointer.y < -20 && pointer.y > -130;
				const [from, to] = isSmall ? [130, width - 130] : [190, width - 170];
				const x = Math.min(width - 40, Math.max(40, isAimed ? pointer.x : chance(from, Math.max(from + 1, to))));
				const [color, other] = [PAPER[Math.floor(Math.random() * 6)]!, PAPER[Math.floor(Math.random() * 6)]!];
				const kind = KINDS[Math.floor(Math.random() * KINDS.length)]!;
				shots.push({
					from: x + chance(-26, 26),
					age: -RISES,
					burst: {
						x,
						y: chance(-60, -50),
						size: kind === "heart" ? 19 : chance(23, 31),
						kind,
						color: kind === "willow" || kind === "palm" ? GOLD.body : color,
						other,
						seed: Math.floor(Math.random() * 9999),
					},
				});
				nextShot = chance(2.2, 5.5);
			}
			for (const shot of shots) shot.age += seconds;
			sift(shots, ({ age, burst }) => age < lastsOf(burst.kind));
		},
		draw(pen, now, scale) {
			const { digits, bottle } = pictures(String(scale), () => ({
				digits: new Map(balloons.map(({ sign }) => [sign, digitOf(sign, isSmall ? 25 : 31, scale)])),
				bottle: bottleOf(scale),
			}));
			bubbles(pen, now, time);
			for (const { burst, from, age } of shots) {
				drawRocket(pen, { x: from, y: -2 }, burst, 1 + age / RISES, GOLD.body, 1.1);
				drawBurst(pen, burst, age, 1.05);
			}
			for (const [n, { sign, home, x, y }] of balloons.entries()) {
				const foot = edgeAt(now, home);
				pen.strokeStyle = isDark ? "#ffffff66" : "#00000040";
				pen.lineWidth = 0.8;
				pen.beginPath();
				pen.moveTo(home, foot);
				pen.quadraticCurveTo(home + Math.sin(time + n) * 5, (foot + y) / 2, x, y + 14);
				pen.stroke();
				lay(pen, digits.get(sign)!, x, y, (x - home) * 0.012 + Math.sin(time * 0.9 + n) * 0.05);
			}
			sticks.forEach((x, n) => {
				const age = (time + 4 + n * 1.7) % (BURNS + PAUSE);
				if (age > BURNS) return;
				const lean = n === 0 ? -0.3 : 0.3;
				const long = 46;
				const left = 14 + (long - 14) * (1 - age / BURNS);
				const at = (far: number) => [x + Math.sin(lean) * far, -Math.cos(lean) * far] as const;
				pen.lineCap = "round";
				for (const [from, to, color, thick] of [
					[0, long, isDark ? "#8a8f98" : "#9aa0a8", 0.9],
					[12, left, "#6d6a66", 2],
				] as const) {
					pen.strokeStyle = color;
					pen.lineWidth = thick;
					pen.beginPath();
					pen.moveTo(...at(from));
					pen.lineTo(...at(to));
					pen.stroke();
				}
				const isOn = eased(age, 0, 0.6) * (1 - eased(age, BURNS - 0.5, BURNS));
				if (isOn > 0) sparkler(pen, ...at(left), 11 * isOn, n * 50, time, isDark ? "#ffd98a" : GOLD.body);
			});
			lay(pen, bottle, table - (isSmall ? 34 : 42), -bottle.height * 0.4 + 1, -0.02, 0.8);
			const met = Math.sin(eased(time - clink, 0, 0.5) * Math.PI);
			for (const side of [-1, 1])
				glass(pen, table + side * (11 - met * 1.8), -side * met * 0.16, isDark, time + side);
			if (time - clink > 0.2 && time - clink < 0.7) {
				const gone = (time - clink - 0.2) / 0.5;
				glow(pen, table, -36, 12, GOLD.light, 0.7 * (1 - gone));
				pen.strokeStyle = alpha(GOLD.body, 1 - gone);
				pen.lineWidth = 1.2;
				pen.beginPath();
				for (const way of [-2.3, -1.57, -0.84]) {
					pen.moveTo(table + Math.cos(way) * (4 + gone * 5), -39 + Math.sin(way) * (4 + gone * 5));
					pen.lineTo(table + Math.cos(way) * (7 + gone * 8), -39 + Math.sin(way) * (7 + gone * 8));
				}
				pen.stroke();
			}
			for (const { x, y, turn, flip, size, color, lies = 0 } of pieces) {
				pen.save();
				pen.globalAlpha = 1 - eased(lies, 22, 26);
				pen.translate(x, y);
				pen.rotate(lies > 0 ? Math.sin(turn) * 0.3 : turn);
				pen.fillStyle = color;
				const high = size * (lies > 0 ? 0.45 : 0.25 + 0.75 * Math.abs(Math.cos(flip)));
				pen.fillRect(-size * 0.7, -high / 2, size * 1.4, high);
				pen.restore();
			}
		},
	};
}

/** A foil balloon: round at its edges, with a seam, a bright side and a few reflections. */
function digitOf(sign: string, size: number, scale: number): Picture {
	const [wide, high] = [size * 1.1, size * 1.4];
	return pictureOf(wide, high, scale, (pen) => {
		pen.font = `800 ${size}px ui-rounded, system-ui, sans-serif`;
		pen.textAlign = "center";
		pen.textBaseline = "alphabetic";
		pen.lineJoin = "round";
		const [x, y] = [wide / 2, high * 0.77];
		const stroke = (color: string | CanvasGradient, thick: number, dx = 0, dy = 0) => {
			pen.strokeStyle = color;
			pen.lineWidth = thick;
			pen.strokeText(sign, x + dx, y + dy);
		};
		const body = pen.createLinearGradient(0, high * 0.1, wide, high * 0.9);
		for (const [at, color] of [
			[0, GOLD.light],
			[0.35, GOLD.body],
			[0.6, "#ffd36b"],
			[1, GOLD.deep],
		] as const)
			body.addColorStop(at, color);
		stroke(GOLD.deep, size * 0.17);
		stroke(body, size * 0.12);
		pen.fillStyle = body;
		pen.fillText(sign, x, y);
		stroke("#ffffff59", size * 0.03, -size * 0.022, -size * 0.03);
		// The knot below.
		pen.fillStyle = GOLD.deep;
		pen.beginPath();
		pen.moveTo(x, y + size * 0.06);
		pen.lineTo(x - 2.4, y + size * 0.17);
		pen.lineTo(x + 2.4, y + size * 0.17);
		pen.fill();
	});
}

function bottleOf(scale: number): Picture {
	const [wide, high] = [24, 66];
	return pictureOf(wide, high, scale, (pen) => {
		const green = pen.createLinearGradient(3, 0, 21, 0);
		for (const [at, color] of [
			[0, "#1d5a3c"],
			[0.28, "#4fa273"],
			[0.5, "#23694a"],
			[1, "#0d3524"],
		] as const)
			green.addColorStop(at, color);
		pen.fillStyle = green;
		pen.beginPath();
		pen.moveTo(9, 8);
		pen.lineTo(15, 8);
		pen.bezierCurveTo(15, 26, 21, 24, 21, 36);
		pen.lineTo(21, 63);
		pen.quadraticCurveTo(21, 66, 18, 66);
		pen.lineTo(6, 66);
		pen.quadraticCurveTo(3, 66, 3, 63);
		pen.lineTo(3, 36);
		pen.bezierCurveTo(3, 24, 9, 26, 9, 8);
		pen.fill();
		const foil = pen.createLinearGradient(8, 0, 16, 0);
		foil.addColorStop(0, GOLD.body);
		foil.addColorStop(0.35, GOLD.light);
		foil.addColorStop(1, GOLD.deep);
		pen.fillStyle = foil;
		pen.beginPath();
		pen.roundRect(8.4, 2, 7.2, 17, [2.4, 2.4, 0.8, 0.8]);
		pen.fill();
		pen.fillStyle = "#fbf4e2";
		pen.fillRect(3, 40, 18, 15);
		pen.fillStyle = GOLD.body;
		pen.fillRect(3, 41.4, 18, 1);
		pen.fillRect(3, 52.6, 18, 1);
		// A star instead of a name.
		pen.beginPath();
		for (let n = 0; n < 10; n++) {
			const [way, far] = [-Math.PI / 2 + (n * Math.PI) / 5, n % 2 === 0 ? 3.6 : 1.5];
			pen.lineTo(12 + Math.cos(way) * far, 47.6 + Math.sin(way) * far);
		}
		pen.fill();
		pen.fillStyle = "#ffffff4d";
		pen.beginPath();
		pen.roundRect(5.4, 33, 1.8, 29, 1);
		pen.fill();
	});
}

function glass(pen: Pen, x: number, lean: number, isDark: boolean, time: number): void {
	const rim = isDark ? "#ffffffa6" : "#8d97a8";
	pen.save();
	pen.translate(x, 0);
	pen.rotate(lean);
	pen.strokeStyle = rim;
	pen.lineWidth = 1.1;
	pen.beginPath();
	pen.moveTo(0, -16);
	pen.lineTo(0, -1.2);
	pen.stroke();
	pen.fillStyle = rim;
	oval(pen, 0, -1, 5.6, 1.1);
	const bowl = (from: number) => {
		const wide = 5.4 - (from + 44) * 0.03;
		pen.beginPath();
		pen.moveTo(-wide, from);
		pen.bezierCurveTo(-6.4, -28, -4.6, -18, 0, -16);
		pen.bezierCurveTo(4.6, -18, 6.4, -28, wide, from);
	};
	pen.fillStyle = isDark ? "#ffffff1f" : "#ffffffb3";
	bowl(-44);
	pen.fill();
	const wine = pen.createLinearGradient(0, -38, 0, -16);
	wine.addColorStop(0, "#ffe29a");
	wine.addColorStop(1, "#eda93a");
	pen.fillStyle = wine;
	bowl(-37);
	pen.fill();
	pen.fillStyle = "#fff6db";
	oval(pen, 0, -37, 5.2, 1.1);
	for (let n = 0; n < 6; n++) {
		const up = (time * (0.35 + random(3, n) * 0.4) + random(4, n)) % 1;
		disc(pen, Math.sin(n * 2.4) * 2.8 * (0.4 + up), -19 - up * 17, 0.65);
	}
	bowl(-44);
	pen.stroke();
	pen.beginPath();
	pen.ellipse(0, -44, 5.4, 1.1, 0, 0, TURN);
	pen.stroke();
	pen.strokeStyle = "#ffffffb3";
	pen.lineWidth = 0.9;
	pen.beginPath();
	pen.moveTo(-3.5, -41);
	pen.quadraticCurveTo(-4.3, -30, -2.8, -23);
	pen.stroke();
	pen.restore();
}

/** Fine bubbles rise in the field itself, most of them at the end of it, where text rarely is. */
function bubbles(pen: Pen, field: Field, time: number): void {
	const { width, height, isDark } = field;
	const color = isDark ? "#ffdf9a" : "#e09a1f";
	inField(pen, field, () => {
		for (let n = 0; n < width / 15; n++) {
			const side = random(8, n, 1) ** 2.2 * 0.42;
			const x = width * (n % 4 === 0 ? side : 1 - side);
			const life = (time * (0.08 + random(8, n, 2) * 0.1) + random(8, n, 3)) % 1;
			const y = height + 4 - life * (height + 8);
			pen.fillStyle = alpha(color, (isDark ? 0.42 : 0.5) * Math.sin(life * Math.PI));
			disc(pen, x + Math.sin(life * 14 + n) * 2, y, 0.8 + random(8, n, 4) * 1.3);
		}
	});
}
