// Letters that rain from the mouse, reading the digits of pi on their way, and light up the words they pass.

import { alpha, readable } from "../../kit/tokens.ts";
import { blend, TURN } from "../scenes/kit.ts";
import { beneath, chance, type Play, sift } from "./stage.ts";

const PI = "3.14159265358979323846264338327950288419716939937510582097494459230781640628620899862803482534211706";
const OTHERS = "+-*/<>=#%&{}[]~abcdefhkmnprstxz";
const [WIDE, TALL] = [13, 17];
const MOST_RAINS = 70;
/** Seconds a word shines, in as many steps. */
const SHINE = 1.5;
const STEPS = ["wizards-play-1", "wizards-play-2", "wizards-play-3"] as const;
const WORD = /[\p{L}\p{N}@.-]/u;

type Rain = {
	readonly column: number;
	row: number;
	readonly speed: number;
	readonly long: number;
	readonly from: number;
	read: number;
};
type Wave = { readonly x: number; readonly y: number; age: number };
type Shining = { readonly range: Range; age: number };

export function letters(): Play {
	const rains: Rain[] = [];
	const waves: Wave[] = [];
	const shining = new Map<string, Shining>();
	let mouse: { x: number; y: number } | undefined;
	let [time, owed, nextWord, column, digit] = [0, 0, 0, -1, 0];
	/** Marks words without a change to the page. */
	const marks = globalThis.Highlight && CSS.highlights ? STEPS.map(() => new Highlight()) : undefined;
	const sheet = new CSSStyleSheet();
	if (marks) {
		sheet.replaceSync(
			`::highlight(${STEPS[0]}) { background-color: var(--semantic-color-background-fill-primary); color: var(--semantic-color-text-on-primary-fill); }
::highlight(${STEPS[1]}) { background-color: color-mix(in srgb, var(--semantic-color-background-fill-primary) 24%, transparent); }
::highlight(${STEPS[2]}) { background-color: color-mix(in srgb, var(--semantic-color-background-fill-primary) 10%, transparent); }`,
		);
		document.adoptedStyleSheets.push(sheet);
		for (const [n, mark] of marks.entries()) CSS.highlights.set(STEPS[n]!, mark);
	}

	const rain = (x: number, y: number, speed = chance(16, 30)) => {
		if (rains.length >= MOST_RAINS) return;
		const row = y / TALL;
		rains.push({ column: Math.floor(x / WIDE), row, from: row, speed, long: Math.floor(chance(7, 17)), read: digit });
		digit = (digit + 7) % PI.length;
	};
	/** Lights up the word at a place, if there is one. */
	const light = (x: number, y: number) => {
		if (!marks) return;
		const caret = beneath(() => document.caretPositionFromPoint?.(x, y));
		const old = caret ? undefined : beneath(() => document.caretRangeFromPoint?.(x, y));
		const node = caret?.offsetNode ?? old?.startContainer;
		if (!(node instanceof Text)) return;
		const at = caret?.offset ?? old?.startOffset ?? 0;
		const { data } = node;
		let [from, to] = [at, at];
		while (from > 0 && WORD.test(data[from - 1]!)) from--;
		while (to < data.length && WORD.test(data[to]!)) to++;
		if (to - from < 2) return;
		const range = document.createRange();
		range.setStart(node, from);
		range.setEnd(node, to);
		// The nearest text can be far from the place.
		const box = range.getBoundingClientRect();
		if (x < box.left - 4 || x > box.right + 4 || y < box.top - 4 || y > box.bottom + 4) return;
		const key = `${Math.round(box.left)} ${Math.round(box.top)}`;
		if (!shining.has(key) && shining.size < 60) shining.set(key, { range, age: 0 });
	};
	const letterAt = (one: Rain, row: number) => {
		const place = Math.floor(row);
		// Now and then one of them changes.
		const turn = Math.floor(time * 3 + one.column * 1.7 + place) % 23;
		return turn === 0
			? OTHERS[(place * 7 + one.column * 3) % OTHERS.length]!
			: PI[(one.read + place - Math.floor(one.from)) % PI.length]!;
	};

	return {
		move(to) {
			mouse = to;
			const now = Math.floor(to.x / WIDE);
			if (now !== column) rain(to.x + chance(-8, 8), to.y + 14);
			column = now;
		},
		press(x, y) {
			waves.push({ x, y, age: 0 });
			for (let n = -4; n <= 4; n++) rain(x + n * WIDE * 1.5, y + Math.abs(n) * 9, chance(22, 40));
		},
		step(seconds, { height }) {
			time += seconds;
			if (mouse) {
				owed += seconds * 7;
				for (; owed >= 1; owed--) rain(mouse.x + chance(-34, 34), mouse.y + chance(10, 26));
			}
			for (const one of rains) one.row += one.speed * seconds;
			sift(rains, ({ row, long }) => (row - long) * TALL < height);
			for (const wave of waves) wave.age += seconds / 0.9;
			sift(waves, ({ age }) => age < 1);
			// A few places at a time: asking the page is what costs.
			nextWord -= seconds;
			if (nextWord <= 0 && rains.length > 0) {
				nextWord = 0.05;
				if (mouse) light(mouse.x + chance(-50, 50), mouse.y + chance(-10, 40));
				for (let n = 0; n < 3; n++) {
					const { column: at, row } = rains[Math.floor(Math.random() * rains.length)]!;
					if (row * TALL < height) light((at + 0.5) * WIDE, row * TALL);
				}
			}
			for (const [key, word] of shining) {
				const before = Math.floor((word.age / SHINE) * 3);
				word.age += seconds;
				const now = Math.floor((word.age / SHINE) * 3);
				if (before === now && word.age !== seconds) continue;
				marks?.[before]?.delete(word.range);
				if (now < 3) marks?.[now]?.add(word.range);
				else shining.delete(key);
			}
		},
		draw(pen, { palette, height }) {
			const { isDark, ground, inks, shine, deep } = palette;
			const strong = readable(inks[1], ground, isDark ? 7 : 5);
			const head = isDark ? shine : blend(strong, deep, 0.5);
			pen.font = `600 14px "Geist Mono", ui-monospace, Menlo, Consolas, monospace`;
			pen.textAlign = "center";
			pen.textBaseline = "middle";
			for (const one of rains) {
				const row = Math.floor(one.row);
				for (let n = 0; n < one.long; n++) {
					const at = row - n;
					if (at < one.from || at * TALL > height) continue;
					// Thin over the page: what is below stays readable.
					pen.fillStyle = n === 0 ? head : alpha(strong, 0.52 * (1 - n / one.long));
					pen.fillText(letterAt(one, at), (one.column + 0.5) * WIDE, at * TALL);
				}
			}
			// A ring of letters around a click.
			for (const { x, y, age } of waves) {
				const radius = 14 + Math.sqrt(age) * 130;
				const count = Math.floor((radius * TURN) / 21);
				pen.fillStyle = alpha(strong, (1 - age) * 0.9);
				for (let n = 0; n < count; n++) {
					const way = (n / count) * TURN;
					pen.fillText(
						PI[(n * 3 + Math.floor(age * 9)) % PI.length]!,
						x + Math.cos(way) * radius,
						y + Math.sin(way) * radius,
					);
				}
			}
		},
		end() {
			if (!marks) return;
			for (const step of STEPS) CSS.highlights.delete(step);
			document.adoptedStyleSheets = document.adoptedStyleSheets.filter((one) => one !== sheet);
		},
	};
}
