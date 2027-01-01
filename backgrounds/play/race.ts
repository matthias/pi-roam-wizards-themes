// The curvy road to play: the mouse steers the car, a click speeds it up or honks at whoever is in its way. The arrow
// keys and space do the same. The picture behind the page drives along (`course`).

import { alpha, readable } from "../../kit/tokens.ts";
import { blend, eased, type Moment } from "../scenes/kit.ts";
import { write } from "../scenes/pixel.ts";
import {
	bendOf,
	CAR,
	course,
	GATE,
	HALF,
	LANE,
	MINE,
	PIECE,
	pixelOf,
	RARE,
	STAGE,
	vehicle,
	viewOf,
} from "../scenes/road.ts";
import { chance, type Held, type Play, sift, wayOf } from "./stage.ts";

/** Meters a second. */
const CRUISE = 32;
const FASTEST = 64;
const OFF_ROAD = 15;
/** How far aside it can go, and how much of that the eye goes along. */
const WIDEST = 7.4;
const ALONG = 0.42;
/** Meters a car is wide here: smaller than in the background, as it is over a page one reads. */
const WIDE = 1.75;
const VIEW = 260;
const MOST = 6;
/** Seconds to begin with, and for each gate. */
const START = 45;
const MORE = 32;

type Other = {
	z: number;
	x: number;
	lane: number;
	readonly pace: number;
	readonly coat: number;
	readonly isVan: boolean;
	isPassed: boolean;
	/** Seconds since it was honked at. */
	honked: number;
};
type Word = { readonly text: string; readonly x: number; y: number; age: number };
type Dust = { x: number; y: number; readonly dx: number; age: number; readonly isSpark: boolean };

/** The most points of this session. */
let best = 0;

export function race(): Play {
	const others: Other[] = [];
	const words: Word[] = [];
	const dust: Dust[] = [];
	let [mouse, aside, drift] = [0.5, 0, 0];
	let [pace, boost, safe, horn] = [CRUISE, 0, 1, 0];
	let [score, row, left, over, time, count] = [0, 0, START, 0, 0, 0];
	let [across, down] = [0, 0];
	const held: Held = { left: false, right: false, space: false };

	const view = () => viewOf(course, across, down);
	const say = (text: string, x: number, y: number) => words.push({ text, x, y, age: 0 });
	const enter = () => {
		const furthest = Math.max(course.here + 40, ...others.map(({ z }) => z));
		const lane = Math.floor(Math.random() * 3) - 1;
		const isRare = ++count % 11 === 0;
		others.push({
			z: furthest + chance(24, 46),
			x: lane * LANE,
			lane,
			pace: isRare ? 27 : chance(14, 23),
			coat: isRare ? RARE : Math.floor(Math.random() * 4),
			isVan: !isRare && Math.random() < 0.2,
			isPassed: false,
			honked: 9,
		});
	};
	const pass = (other: Other, x: number, y: number) => {
		other.isPassed = true;
		row++;
		const isClose = Math.abs(other.x - aside) < 2.7;
		const points = other.coat === RARE ? 314 : (isClose ? 25 : 10) * Math.min(5, 1 + Math.floor(row / 5));
		score += points;
		best = Math.max(best, score);
		say(isClose && other.coat !== RARE ? `CLOSE +${points}` : `+${points}`, x, y);
	};
	const crash = (other: Other, x: number, y: number) => {
		pace = 9;
		[boost, row, safe] = [0, 0, 2.2];
		other.z += 9;
		drift = Math.sign(aside - other.x || 1) * 9;
		for (let n = 0; n < 22; n++) dust.push({ x, y: y - 8, dx: chance(-60, 60), age: 0, isSpark: true });
	};
	const restart = () => {
		[pace, boost, safe, score, row, left, over] = [CRUISE, 0, 1, 0, 0, START, 0];
		others.length = 0;
	};

	const push = () => {
		if (over > 1.2) return restart();
		if (over > 0) return;
		const ahead = others
			.filter(({ z, x }) => z > course.here + CAR && z < course.here + CAR + 42 && Math.abs(x - aside) < 2.3)
			.toSorted((one, other) => one.z - other.z)[0];
		if (ahead === undefined || ahead.honked < 1) {
			boost = 1.5;
			return;
		}
		horn = 0.5;
		ahead.honked = 0;
		ahead.lane = ahead.lane === 0 ? (aside > ahead.x ? -1 : 1) : 0;
	};

	return {
		pixel: pixelOf,
		move({ x }) {
			mouse = x / window.innerWidth;
		},
		key(key, isDown) {
			held[key] = isDown;
			if (key === "space" && isDown) push();
		},
		press: push,
		step(seconds, { width, height }) {
			const size = pixelOf(height);
			[across, down] = [Math.ceil(width / size), Math.ceil(height / size)];
			time += seconds;
			for (const word of words) {
				word.age += seconds;
				word.y -= seconds * 12;
			}
			sift(words, ({ age }) => age < 1.1);
			sift(dust, (one) => {
				one.age += seconds / 0.5;
				one.x += one.dx * seconds;
				one.y -= seconds * (one.isSpark ? 26 * (1 - one.age * 1.8) : 10);
				return one.age < 1;
			});
			safe = Math.max(0, safe - seconds);
			horn = Math.max(0, horn - seconds);
			boost = Math.max(0, boost - seconds);
			const isOff = Math.abs(aside) > HALF + 0.3;
			const aim = over > 0 ? 0 : isOff ? OFF_ROAD : boost > 0 ? FASTEST : CRUISE;
			pace += (aim - pace) * (1 - Math.exp(-seconds * (aim > pace ? 1.5 : isOff ? 3 : 0.55)));
			const before = course.here;
			course.here += pace * seconds;

			// Once from side to side in a good second.
			mouse = Math.min(0.98, Math.max(0.02, mouse + wayOf(held) * seconds * 0.8));
			const target = Math.max(-1, Math.min(1, (mouse - 0.5) * 2.1)) * WIDEST;
			const pull =
				(target - aside) * Math.min(5.5, pace * 0.16) - bendOf(course.here + 20, course.seed) * pace * 0.045;
			drift += (pull - drift) * (1 - Math.exp(-seconds * 9));
			aside = Math.max(-WIDEST, Math.min(WIDEST, aside + drift * seconds));
			course.aside = aside * ALONG;
			const place = view();
			const mine = place(course.here + CAR);
			const [x, y] = [mine.x + aside * mine.scale, mine.y];
			if (isOff && pace > 6 && Math.random() < seconds * 40)
				dust.push({ x: x + chance(-22, 22), y: y - 1, dx: chance(-14, 14), age: 0, isSpark: false });

			if (over > 0) {
				over += seconds;
				return;
			}
			left -= seconds;
			if (left <= 0) {
				left = 0;
				over = 0.01;
				return;
			}
			const gate = (z: number) => Math.floor((z + CAR - GATE * PIECE) / STAGE);
			if (gate(course.here) > gate(before)) {
				left = Math.min(99, left + MORE);
				score += 100;
				best = Math.max(best, score);
				say(`TIME +${MORE}`, across / 2, down * 0.42);
			}
			while (others.length < MOST) enter();
			for (const other of others) {
				other.honked += seconds;
				other.z += other.pace * seconds;
				other.x += (other.lane * LANE - other.x) * (1 - Math.exp(-seconds * 3.2));
				const away = other.z - course.here - CAR;
				if (safe === 0 && Math.abs(away) < 2.4 && Math.abs(other.x - aside) < 1.75) crash(other, x, y);
				else if (!other.isPassed && away < -1) pass(other, x, y - 40);
			}
			sift(others, ({ z }) => z > course.here + 1.5 && z < course.here + 600);
		},
		draw(pen, { palette, width, height }) {
			const size = pixelOf(height);
			pen.save();
			pen.scale(size, size);
			pen.imageSmoothingEnabled = false;
			const { isDark, warm, deep, shine, inks, ground } = palette;
			const moment: Moment = { width, height, time, density: 0, seed: 0, palette };
			const ink = readable(isDark ? shine : deep, ground, 7);
			const place = view();

			/** Behind the top of a hill there is no car to see. */
			const crests: number[] = [];
			let crest = down;
			const first = Math.ceil((course.here + 2) / PIECE);
			for (let n = 0; n * PIECE < VIEW; n++) {
				crest = Math.min(crest, place((first + n) * PIECE).y);
				crests.push(crest);
			}
			const show = (other: Other) => {
				const at = place(other.z);
				const hidden = crests[Math.max(0, Math.floor(other.z / PIECE) - first)] ?? 0;
				const high = WIDE * at.scale;
				if (at.away > VIEW || at.y - high > hidden) return;
				pen.save();
				pen.beginPath();
				pen.rect(0, 0, across, Math.max(at.y, hidden) === at.y && hidden < at.y - 1 ? hidden : down);
				pen.clip();
				vehicle(pen, moment, other, {
					x: at.x + other.x * at.scale,
					y: at.y,
					width: WIDE * at.scale,
					opacity: Math.min(1 - eased(at.away / VIEW, 0.7, 1), eased(at.away, 1.8, 4.5)),
				});
				if (other.honked < 0.7 && at.away > CAR)
					write(pen, "!", at.x + other.x * at.scale - 1, at.y - high - 3, ink);
				pen.restore();
			};
			const sorted = others.toSorted((one, other) => other.z - one.z);
			for (const other of sorted) if (other.z >= course.here + CAR) show(other);

			const at = place(course.here + CAR);
			const x = at.x + aside * at.scale;
			const isHurt = safe > 0 && safe < 2.2 && score + row > 0;
			for (const one of dust) {
				pen.fillStyle = alpha(one.isSpark ? warm : blend(warm, inks[1], 0.5), 1 - one.age);
				const wide = one.isSpark ? 1 : 2 + Math.round(one.age * 3);
				pen.fillRect(Math.round(one.x), Math.round(one.y), wide, wide);
			}
			const isOff = Math.abs(aside) > HALF + 0.3;
			vehicle(
				pen,
				moment,
				{ coat: MINE, isVan: false, lean: Math.max(-2, Math.min(2, Math.round(drift / 5))) },
				{
					x,
					y: at.y + (isOff && pace > 6 ? Math.floor(time * 12) % 2 : 0),
					width: WIDE * at.scale,
					// Twice a second.
					opacity: isHurt && Math.floor(safe * 4) % 2 === 1 ? 0.45 : 1,
				},
			);
			if (boost > 0)
				for (const side of [-1, 1]) {
					const long = 2 + (Math.floor(time * 8) % 3);
					pen.fillStyle = warm;
					pen.fillRect(Math.round(x + side * 9) - 1, Math.round(at.y) - 3, 3, long);
					pen.fillStyle = shine;
					pen.fillRect(Math.round(x + side * 9), Math.round(at.y) - 3, 1, long - 1);
				}
			if (horn > 0)
				for (const side of [-1, 1])
					for (let ring = 0; ring < 3; ring++) {
						if (ring / 3 > (0.5 - horn) * 3) continue;
						pen.fillStyle = alpha(ink, Math.min(1, horn * 4));
						const [from, tall] = [Math.round(x + side * (15 + ring * 4)), 5 + ring * 4];
						pen.fillRect(from, Math.round(at.y - 24 - tall / 2), 1, tall);
					}
			for (const other of sorted) if (other.z < course.here + CAR) show(other);

			const label = (text: string, middle: number, top: number, color: string, faint = 1) => {
				const wide = text.length * 4 - 1;
				const from = Math.round(Math.max(3, Math.min(across - wide - 3, middle - wide / 2)));
				pen.fillStyle = alpha(ground, 0.82 * faint);
				pen.fillRect(from - 2, Math.round(top) - 2, wide + 4, 9);
				write(pen, text, from, top, alpha(color, faint));
			};
			for (const { text, x, y, age } of words) label(text, x, y, ink, 1 - eased(age, 0.6, 1.1));
			const plate = across - 73;
			pen.fillStyle = alpha(ground, 0.82);
			pen.fillRect(plate - 3, down - 27, 73, 24);
			write(pen, String(score).padStart(6, "0"), plate, down - 24, ink);
			write(pen, `HI ${String(best).padStart(6, "0")}`, plate, down - 17, alpha(ink, 0.8));
			write(pen, `${Math.round(pace * 3.6)}`.padStart(3, " "), plate + 40, down - 10, ink);
			write(pen, "KM/H", plate + 53, down - 10, alpha(ink, 0.8));
			write(pen, `TIME ${String(Math.ceil(left)).padStart(2, "0")}`, plate, down - 10, ink);
			if (over > 0) {
				const [x, y] = [Math.round(across / 2 - 36), Math.round(down * 0.4)];
				pen.fillStyle = alpha(ground, 0.88);
				pen.fillRect(x - 6, y - 6, 84, 22);
				pen.translate(x, y);
				pen.scale(2, 2);
				write(pen, "GAME OVER", 0, 0, ink);
			}
			pen.restore();
		},
	};
}
