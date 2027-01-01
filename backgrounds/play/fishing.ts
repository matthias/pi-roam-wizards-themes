// A fishing line under the mouse: fish come to a hook that hangs still, nibble and bite; a click then pulls them up.

import type { Palette } from "../glass.ts";
import { alpha, readable } from "../../kit/tokens.ts";
import { blend, disc, eased, type Pen, TURN } from "../scenes/kit.ts";
import { fish, type Paint } from "../scenes/reef.ts";
import { chance, type Play, sift } from "./stage.ts";

/** Joints of the line. */
const JOINTS = 18;
/** From how far a fish notices the hook, and how fast that may move, in pixels and seconds. */
const NOTICES = 460;
const CALM = 420;
/** Seconds a fish holds on by itself. */
const HOLDS = 1.3;

type Kind = "small" | "striped" | "pink" | "round" | "big" | "boot";
/** `size`: half as long as it is; `often`: how many of them there are to the others. */
const KINDS: Readonly<Record<Kind, { readonly size: number; readonly pace: number; readonly often: number }>> = {
	small: { size: 15, pace: 70, often: 5 },
	striped: { size: 23, pace: 52, often: 4 },
	pink: { size: 19, pace: 60, often: 3 },
	round: { size: 22, pace: 30, often: 2 },
	big: { size: 74, pace: 44, often: 0.9 },
	boot: { size: 22, pace: 0, often: 1.1 },
};
const NAMES = Object.keys(KINDS) as readonly Kind[];
const AROUND = 8;
/** Pulls a big one takes. */
const PULLS = 6;

type State = "swims" | "comes" | "nibbles" | "bites" | "caught" | "flees";
type Swimmer = {
	readonly kind: Kind;
	x: number;
	y: number;
	dx: number;
	dy: number;
	/** -1 to 1: which way it looks. */
	facing: number;
	state: State;
	/** Seconds it has been in that. */
	since: number;
	/** Nibbles until it bites. */
	nibbles: number;
	/** Seconds before it takes an interest again. */
	shy: number;
	readonly home: number;
	readonly beat: number;
	pulled: number;
};
type Joint = { x: number; y: number; wasX: number; wasY: number };
type Ring = { readonly x: number; y: number; age: number; readonly isBubble: boolean; readonly size: number };

/** Those of this session. */
const caught: Record<Kind, number> = { small: 0, striped: 0, pink: 0, round: 0, big: 0, boot: 0 };

export function fishing(): Play {
	const swimmers: Swimmer[] = [];
	const line: Joint[] = [];
	const rings: Ring[] = [];
	let mouse = { x: Number.NaN, y: Number.NaN };
	let [time, calm, twitch, reel, shown, top] = [0, 0, 0, 0, 0, 0];
	let [width, height] = [0, 0];

	const hook = () => line[JOINTS - 1]!;
	const go = (one: Swimmer, state: State) => {
		one.state = state;
		one.since = 0;
	};
	const flee = (one: Swimmer) => {
		go(one, "flees");
		one.shy = chance(4, 9);
		const way = one.x < hook().x ? -1 : 1;
		one.dx = way * 330;
		one.dy = chance(-90, 90);
	};
	const enter = () => {
		const free = NAMES.filter(
			(kind) => !(kind === "big" || kind === "boot") || !swimmers.some((one) => one.kind === kind),
		);
		let luck = Math.random() * free.reduce((all, kind) => all + KINDS[kind].often, 0);
		const kind =
			free.find((one) => {
				luck -= KINDS[one].often;
				return luck <= 0;
			}) ?? "small";
		const way = Math.random() < 0.5 ? 1 : -1;
		const y = height * chance(0.16, 0.9);
		const isBoot = kind === "boot";
		swimmers.push({
			kind,
			x: isBoot ? width * chance(0.2, 0.8) : way > 0 ? -90 : width + 90,
			y: isBoot ? height + 40 : y,
			dx: way * KINDS[kind].pace,
			dy: 0,
			facing: way,
			state: "swims",
			since: 0,
			nibbles: 0,
			shy: 0,
			home: y,
			beat: chance(0, TURN),
			pulled: 0,
		});
	};
	const bubbles = (x: number, y: number, many: number) => {
		for (let n = 0; n < many; n++)
			rings.push({
				x: x + chance(-14, 14),
				y: y + chance(-10, 10),
				age: -n * 0.05,
				isBubble: true,
				size: chance(1.5, 5),
			});
	};
	/** Where the mouth of a fish has to be for its middle to be there. */
	const mouth = ({ kind, facing }: Swimmer) => Math.sign(facing || 1) * KINDS[kind].size * 0.95;
	const onHook = () => swimmers.find(({ state }) => state === "bites" || state === "caught");

	/** The line hangs from above and is dragged through water, so its joints lag. */
	const hang = (seconds: number) => {
		if (line.length === 0)
			for (let n = 0; n < JOINTS; n++) line.push({ x: mouse.x, y: -20, wasX: mouse.x, wasY: -20 });
		top += (mouse.x - top) * (1 - Math.exp(-seconds * 2.2));
		const slow = Math.exp(-seconds * 5.5);
		const pull = onHook();
		// Far enough for the largest to be out of sight.
		const toY = mouse.y - reel * (mouse.y + 220);
		line.forEach((joint, n) => {
			const [x, y] = [joint.x, joint.y];
			const sway = Math.sin(time * 0.9 + n * 0.35) * 14 * (n / JOINTS);
			joint.x += (x - joint.wasX) * slow + sway * seconds * seconds * 8;
			joint.y += (y - joint.wasY) * slow + 260 * seconds * seconds;
			joint.wasX = x;
			joint.wasY = y;
		});
		const end = hook();
		const stiff = 1 - Math.exp(-seconds * 15);
		end.x += (mouse.x - end.x) * stiff;
		end.y += (toY - end.y) * stiff + twitch;
		if (pull?.kind === "big" && pull.state === "bites") {
			end.x += Math.sin(time * 9) * 5 + pull.facing * 3;
			end.y += Math.cos(time * 7) * 4 + 3;
		}
		twitch *= Math.exp(-seconds * 16);
		// A little longer than the way is, so it hangs in a bow.
		const long = (Math.hypot(end.x - top, end.y + 20) * 1.012) / (JOINTS - 1);
		for (let round = 0; round < 14; round++) {
			line[0]!.x = top;
			line[0]!.y = -20;
			for (let n = 1; n < JOINTS; n++) {
				const [one, other] = [line[n - 1]!, line[n]!];
				const [dx, dy] = [other.x - one.x, other.y - one.y];
				const far = Math.hypot(dx, dy) || 1;
				const much = (far - long) / far;
				const isEnd = n === JOINTS - 1;
				if (n > 1) {
					one.x += dx * much * (isEnd ? 1 : 0.5);
					one.y += dy * much * (isEnd ? 1 : 0.5);
				}
				if (!isEnd) {
					other.x -= dx * much * 0.5;
					other.y -= dy * much * 0.5;
				}
			}
		}
	};

	const swim = (one: Swimmer, seconds: number) => {
		const { pace, size } = KINDS[one.kind];
		const at = hook();
		one.since += seconds;
		one.shy = Math.max(0, one.shy - seconds);
		const [tipX, tipY] = [at.x, at.y + 9];
		const far = Math.hypot(tipX - one.x, tipY - one.y);
		const ease = (dx: number, dy: number, quick: number) => {
			const share = 1 - Math.exp(-seconds * quick);
			one.dx += (dx - one.dx) * share;
			one.dy += (dy - one.dy) * share;
		};
		const isFree = onHook() === undefined && reel === 0;
		if (one.kind === "boot" && one.state === "swims") {
			// It drifts, and hangs on by itself.
			ease(Math.sin(time * 0.3 + one.beat) * 12, one.y > height * 0.86 ? -26 : Math.sin(time * 0.5) * 7, 1.5);
			if (isFree && one.shy === 0 && far < 34) {
				go(one, "bites");
				twitch = 7;
			}
		} else if (one.state === "swims") {
			const way = Math.sign(one.dx) || 1;
			ease(way * pace, (one.home - one.y) * 0.5 + Math.sin(time * 0.8 + one.beat) * 16, 1.6);
			const rivals = swimmers.filter(({ state }) => state === "comes" || state === "nibbles").length;
			if (isFree && one.shy === 0 && rivals < 3 && calm > 0.5 && far < NOTICES && Math.random() < seconds * 1.1) {
				go(one, "comes");
				one.nibbles = one.kind === "big" ? 1 : 1 + Math.floor(Math.random() * 3);
			}
		} else if (one.state === "comes" || one.state === "nibbles") {
			if (!isFree || calm === 0) {
				go(one, "swims");
				one.shy = chance(0.6, 2);
				return;
			}
			const side = one.x < tipX ? -1 : 1;
			// First it looks from a little way off, then its mouth touches the hook now and then.
			const isTouching = one.state === "nibbles" && one.since % 0.9 > 0.62;
			const off = size * 0.95 + (isTouching ? 0 : 17);
			const [toX, toY] = [tipX + side * off - one.x, tipY - one.y + Math.sin(time * 2 + one.beat) * 4];
			const near = Math.hypot(toX, toY);
			const speed = Math.min(pace * 1.5 + 20, near * (isTouching ? 14 : 3));
			ease((toX / (near || 1)) * speed, (toY / (near || 1)) * speed, isTouching ? 16 : 5);
			one.facing += (-side - one.facing) * (1 - Math.exp(-seconds * 7));
			if (one.state === "comes" && near < 12) go(one, "nibbles");
			else if (one.state === "nibbles" && one.since > 0.9) {
				one.since = 0;
				twitch = 4;
				rings.push({ x: tipX, y: tipY, age: 0, isBubble: false, size: 13 });
				if (one.nibbles-- <= 0) {
					go(one, "bites");
					twitch = 13;
					bubbles(tipX, tipY, 4);
				}
			}
			one.x += one.dx * seconds;
			one.y += one.dy * seconds;
			return;
		} else if (one.state === "flees") {
			ease(Math.sign(one.dx) * pace, 0, 1.1);
			if (one.since > 1.6) {
				go(one, "swims");
				one.shy = Math.max(one.shy, 3);
			}
		} else {
			// On the hook: it hangs from its mouth, and turns towards the line as it is pulled.
			const isPulled = one.state === "caught";
			one.facing += ((Math.sign(one.facing) || 1) - one.facing) * 0.2;
			const up = isPulled ? 1 : 0;
			const turn = isPulled ? -Math.PI / 2 + Math.sin(time * 17) * 0.16 : 0;
			const reach = one.kind === "boot" ? 0 : size * 0.95;
			const [x, y] = [
				tipX - (up ? Math.cos(turn) * reach : mouth(one)),
				tipY + (one.kind === "boot" ? size * 0.7 : up * -Math.sin(turn) * reach),
			];
			const share = 1 - Math.exp(-seconds * 20);
			one.x += (x - one.x) * share;
			one.y += (y - one.y) * share;
			one.dx = one.dy = 0;
			const holds = one.kind === "big" ? 7 : one.kind === "boot" ? 60 : HOLDS;
			if (!isPulled) {
				if (one.kind !== "boot" && Math.random() < seconds * 7) twitch = chance(3, 8);
				one.pulled = Math.max(0, one.pulled - seconds * 0.55);
				if (one.since > holds) flee(one);
			}
			return;
		}
		one.x += one.dx * seconds;
		one.y += one.dy * seconds;
		if (Math.abs(one.dx) > 4 && one.kind !== "boot")
			one.facing += (Math.sign(one.dx) - one.facing) * (1 - Math.exp(-seconds * 5));
		if (one.state === "swims" && one.kind !== "boot") {
			if (one.x < 30 && one.dx < 0 && one.x > -80 && Math.random() < 0.3) one.dx = pace;
			if (one.x > width - 30 && one.dx > 0 && one.x < width + 80 && Math.random() < 0.3) one.dx = -pace;
		}
	};

	return {
		move({ x, y, speed }) {
			mouse = { x, y };
			if (speed > CALM) calm = 0;
		},
		press(x, y) {
			mouse = { x, y };
			const one = onHook();
			if (reel > 0 || one?.state === "caught") return;
			rings.push({ x, y, age: 0, isBubble: false, size: 26 });
			if (one === undefined) {
				// The jerk frightens those around it.
				twitch = -16;
				calm = 0;
				for (const other of swimmers)
					if (other.kind !== "boot" && Math.hypot(other.x - x, other.y - y) < 130 && other.state !== "swims")
						flee(other);
				return;
			}
			twitch = -22;
			bubbles(one.x, one.y, 6);
			if (one.kind === "big" && ++one.pulled < PULLS) return;
			go(one, "caught");
			shown = Math.max(shown, 0.01);
		},
		step(seconds, stage) {
			[width, height] = [stage.width, stage.height];
			time += seconds;
			calm += seconds;
			if (Number.isNaN(mouse.x)) mouse = { x: width / 2, y: height * 0.4 };
			if (line.length === 0) top = mouse.x;
			const one = onHook();
			if (one?.state === "caught") {
				reel = Math.min(1.35, reel + seconds * (0.25 + reel * 2.4) * (one.kind === "big" ? 0.6 : 1));
				if (one.y < -KINDS[one.kind].size * 1.4) {
					caught[one.kind]++;
					shown = 1;
					swimmers.splice(swimmers.indexOf(one), 1);
				}
			} else reel = reel < 0.01 ? 0 : reel * Math.exp(-seconds * 3.4);
			hang(seconds);
			for (const other of swimmers) swim(other, seconds);
			sift(swimmers, ({ x, y }) => x > -140 && x < width + 140 && y < height + 140);
			if (swimmers.length < AROUND && Math.random() < seconds * 1.4) enter();
			for (const ring of rings) {
				ring.age += seconds / (ring.isBubble ? 1.5 : 0.6);
				if (ring.isBubble && ring.age > 0) ring.y -= seconds * (40 + ring.size * 9);
			}
			sift(rings, ({ age }) => age < 1);
		},
		draw(pen, { palette }) {
			const { isDark, shine, deep, ground, inks } = palette;
			const strong = isDark ? shine : blend(deep, inks[1], 0.2);
			for (const one of swimmers)
				if (one.state !== "caught" && one.state !== "bites") swimmer(pen, one, palette, time);
			pen.lineCap = pen.lineJoin = "round";
			const at = hook();
			for (const [color, wide] of [
				[alpha(ground, 0.7), 3.4],
				[strong, 1.3],
			] as const) {
				pen.strokeStyle = color;
				pen.lineWidth = wide;
				pen.beginPath();
				pen.moveTo(line[0]!.x, line[0]!.y);
				for (let n = 1; n < JOINTS - 1; n++) {
					const [one, next] = [line[n]!, line[n + 1]!];
					pen.quadraticCurveTo(one.x, one.y, (one.x + next.x) / 2, (one.y + next.y) / 2);
				}
				pen.lineTo(at.x, at.y);
				pen.stroke();
			}
			hookAt(pen, at, line[JOINTS - 3]!, palette);
			for (const one of swimmers)
				if (one.state === "caught" || one.state === "bites") swimmer(pen, one, palette, time);
			for (const { x, y, age, isBubble, size } of rings) {
				if (age < 0) continue;
				pen.strokeStyle = alpha(strong, (1 - age) * 0.7);
				pen.lineWidth = isBubble ? 1 : 1.6;
				pen.beginPath();
				pen.arc(x + (isBubble ? Math.sin(age * 9 + size) * 4 : 0), y, isBubble ? size : size * eased(age), 0, TURN);
				pen.stroke();
			}
			if (shown > 0) counts(pen, palette, width, height);
		},
	};
}

/** The hook, turned as the end of the line is. */
function hookAt(pen: Pen, at: Joint, before: Joint, { isDark, shine, deep, warm, ground }: Palette): void {
	pen.save();
	pen.translate(at.x, at.y);
	pen.rotate(Math.max(-0.9, Math.min(0.9, -Math.atan2(at.x - before.x, Math.max(1, at.y - before.y)) * 0.8)));
	for (const [color, wide] of [
		[alpha(ground, 0.8), 4.6],
		[isDark ? shine : deep, 2.1],
	] as const) {
		pen.strokeStyle = color;
		pen.lineWidth = wide;
		pen.beginPath();
		pen.moveTo(0, 0);
		pen.lineTo(0, 13);
		pen.arc(-5, 13, 5, 0, Math.PI * 0.95);
		pen.lineTo(-7.5, 10);
		pen.stroke();
	}
	// The bait.
	pen.fillStyle = warm;
	disc(pen, 0, 1, 3.4);
	pen.fillStyle = shine;
	disc(pen, -1, 0, 1.1);
	pen.restore();
}

function paintOf(kind: Kind, { isDark, inks, shine, warm, deep }: Palette): Paint {
	const [light, water, pink] = inks;
	if (kind === "striped")
		return { body: warm, fin: blend(warm, pink, 0.6), mark: isDark ? deep : blend(shine, warm, 0.1) };
	if (kind === "pink") return { body: pink, fin: blend(pink, warm, 0.5), mark: deep };
	if (kind === "big")
		return isDark
			? { body: blend(light, shine, 0.35), fin: blend(light, deep, 0.3), mark: shine }
			: { body: blend(water, deep, 0.5), fin: blend(water, deep, 0.7), mark: shine };
	return {
		body: isDark ? blend(light, shine, 0.6) : blend(water, deep, 0.3),
		fin: isDark ? light : blend(water, deep, 0.55),
		mark: isDark ? deep : shine,
	};
}

/** One of them at its place. */
function swimmer(pen: Pen, one: Swimmer, palette: Palette, time: number): void {
	const { kind, x, y, dx, dy, facing, state, beat } = one;
	const { size } = KINDS[kind];
	pen.save();
	pen.translate(x, y);
	if (kind === "boot") {
		pen.rotate(Math.sin(time * (state === "caught" ? 7 : 0.8) + beat) * 0.22);
		pen.scale(size, size);
		boot(pen, palette);
	} else {
		const way = facing < 0 ? -1 : 1;
		pen.scale(way * Math.max(0.25, Math.abs(facing)), 1);
		if (state === "caught") pen.rotate(-Math.PI / 2 + Math.sin(time * 17) * 0.16);
		else if (state === "bites") pen.rotate(Math.sin(time * 13) * 0.2);
		else pen.rotate(Math.max(-0.6, Math.min(0.6, Math.atan2(dy, Math.abs(dx) + 25))));
		pen.scale(size, size);
		const hurry = state === "bites" || state === "caught" || state === "flees" ? 21 : 7;
		body(pen, kind, palette, time * hurry + beat);
	}
	pen.restore();
}

/** A fish at 0, 0 that looks to the right and is 2 long. */
function body(pen: Pen, kind: Kind, palette: Palette, beat: number): void {
	const paint = paintOf(kind, palette);
	const { shine, deep, warm, pink } = { ...palette, pink: palette.inks[2] };
	if (kind === "round") {
		pen.fillStyle = blend(pink, warm, 0.5);
		pen.beginPath();
		pen.moveTo(-0.6, 0);
		pen.lineTo(-1.1, -0.34 + Math.sin(beat) * 0.15);
		pen.lineTo(-1.1, 0.34 + Math.sin(beat) * 0.15);
		pen.fill();
		pen.beginPath();
		for (let n = 0; n < 32; n++) {
			const [way, out] = [(n / 32) * TURN, n % 2 === 0 ? 0.92 : 0.7];
			pen.lineTo(Math.cos(way) * out, Math.sin(way) * out * 0.9);
		}
		pen.fill();
		pen.fillStyle = warm;
		disc(pen, 0, 0, 0.7);
		pen.fillStyle = blend(shine, warm, 0.25);
		pen.beginPath();
		pen.ellipse(0.05, 0.28, 0.56, 0.36, 0, 0, TURN);
		pen.fill();
		pen.fillStyle = blend(warm, pink, 0.6);
		for (const [x, y] of [
			[-0.35, -0.3],
			[-0.05, -0.45],
			[-0.42, 0.02],
			[-0.12, -0.15],
		] as const)
			disc(pen, x, y, 0.07);
	} else {
		fish(pen, paint, beat, kind !== "small" && kind !== "big");
		if (kind === "big") {
			// Teeth, gills and an old scar: not one for every day.
			pen.strokeStyle = blend(paint.body, shine, 0.4);
			pen.lineWidth = 0.035;
			for (const at of [0.26, 0.34, 0.42]) {
				pen.beginPath();
				pen.arc(at - 0.3, 0, 0.32, -0.6, 0.6);
				pen.stroke();
			}
			pen.beginPath();
			pen.moveTo(-0.35, -0.12);
			pen.lineTo(-0.1, 0.04);
			pen.moveTo(-0.28, 0.04);
			pen.lineTo(-0.16, -0.12);
			pen.stroke();
			pen.strokeStyle = deep;
			pen.beginPath();
			pen.moveTo(0.97, 0.05);
			pen.quadraticCurveTo(0.8, 0.14, 0.62, 0.1);
			pen.stroke();
		}
	}
	const [x, y, wide] =
		kind === "round" ? [0.42, -0.2, 0.17] : kind === "big" ? [0.62, -0.1, 0.06] : [0.66, -0.07, 0.12];
	pen.fillStyle = shine;
	disc(pen, x, y, wide);
	pen.fillStyle = deep;
	disc(pen, x + wide * 0.25, y, wide * 0.55);
}

function boot(pen: Pen, { deep, warm, shine, isDark }: Palette): void {
	const leather = isDark ? blend(warm, deep, 0.35) : blend(deep, warm, 0.45);
	pen.fillStyle = leather;
	pen.beginPath();
	pen.moveTo(-0.5, -0.8);
	pen.lineTo(0.12, -0.8);
	pen.lineTo(0.16, 0.05);
	pen.quadraticCurveTo(0.85, 0.12, 0.85, 0.55);
	pen.lineTo(-0.5, 0.55);
	pen.fill();
	pen.fillStyle = blend(leather, shine, 0.45);
	pen.fillRect(-0.56, -0.86, 0.74, 0.17);
	pen.fillStyle = isDark ? blend(leather, shine, 0.7) : deep;
	pen.fillRect(-0.52, 0.52, 1.4, 0.15);
	pen.fillRect(-0.52, 0.6, 0.38, 0.2);
	pen.strokeStyle = shine;
	pen.lineWidth = 0.06;
	for (const y of [-0.45, -0.22, 0.01]) {
		pen.beginPath();
		pen.moveTo(-0.12, y);
		pen.lineTo(0.14, y - 0.08);
		pen.stroke();
	}
}

/** What was caught, by kind. */
function counts(pen: Pen, palette: Palette, width: number, height: number): void {
	const kinds = NAMES.filter((kind) => caught[kind] > 0);
	if (kinds.length === 0) return;
	const each = 58;
	const left = width - 16 - kinds.length * each;
	pen.fillStyle = alpha(palette.ground, 0.88);
	pen.beginPath();
	pen.roundRect(left - 8, height - 50, kinds.length * each + 12, 36, 10);
	pen.fill();
	pen.font = "600 14px ui-sans-serif, system-ui, sans-serif";
	pen.textBaseline = "middle";
	pen.textAlign = "left";
	kinds.forEach((kind, n) => {
		pen.save();
		pen.translate(left + n * each + 14, height - 32);
		const size = kind === "big" ? 15 : kind === "small" ? 9 : 11;
		pen.scale(size, size);
		if (kind === "boot") boot(pen, palette);
		else body(pen, kind, palette, 0);
		pen.restore();
		pen.fillStyle = readable(palette.isDark ? palette.shine : palette.deep, palette.ground, 7);
		pen.fillText(String(caught[kind]), left + n * each + 34, height - 31);
	});
}
