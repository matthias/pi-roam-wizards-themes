// Pictures in large pixels: all of one is drawn small on a single grid, and then shown larger without smoothing.

import { alpha } from "../../kit/tokens.ts";
import { blend, type Moment, type Pen, stamp } from "./kit.ts";

const SMALL = new WeakMap<object, HTMLCanvasElement>();
const SOFT = new WeakMap<object, HTMLCanvasElement>();

/** Draws in a picture `1 / size` as large. `paint` works in whole pixels of that. */
export function inPixels(
	pen: Pen,
	{ width, height }: Moment,
	size: number,
	paint: (pen: Pen, across: number, down: number) => void,
): void {
	const [across, down] = [Math.ceil(width / size), Math.ceil(height / size)];
	pen.save();
	pen.imageSmoothingEnabled = false;
	if (typeof document === "undefined") {
		pen.scale(size, size);
		paint(pen, across, down);
	} else {
		const small = SMALL.get(pen.canvas) ?? document.createElement("canvas");
		SMALL.set(pen.canvas, small);
		if (small.width !== across || small.height !== down) {
			small.width = across;
			small.height = down;
		}
		const own = small.getContext("2d", { alpha: false })!;
		own.imageSmoothingEnabled = false;
		paint(own, across, down);
		pen.drawImage(small, 0, 0, across * size, down * size);
	}
	pen.restore();
}

/** A picture made of characters, each a pixel in its color. */
export function pixels(pen: Pen, rows: readonly string[], colors: Readonly<Record<string, string>>): void {
	rows.forEach((row, y) => {
		for (let x = 0; x < row.length; x++) {
			const color = colors[row[x]!];
			if (color === undefined) continue;
			pen.fillStyle = color;
			pen.fillRect(x, y, 1, 1);
		}
	});
}

/** Three by five, three bits a row. */
const GLYPHS: Readonly<Record<string, string>> = {
	0: "75557",
	1: "26227",
	2: "71747",
	3: "71717",
	4: "55711",
	5: "74717",
	6: "74757",
	7: "71122",
	8: "75757",
	9: "75717",
	A: "25755",
	B: "65656",
	C: "34443",
	D: "65556",
	E: "74647",
	F: "74644",
	G: "34553",
	H: "55755",
	I: "72227",
	J: "11152",
	K: "55655",
	L: "44447",
	M: "57755",
	N: "65555",
	O: "25552",
	P: "65644",
	Q: "25563",
	R: "65655",
	S: "34216",
	T: "72222",
	U: "55557",
	V: "55552",
	W: "55775",
	X: "55255",
	Y: "55222",
	Z: "71247",
	"/": "11244",
	":": "02020",
	"+": "02720",
	"!": "22202",
};

export function write(pen: Pen, text: string, x: number, y: number, color: string): void {
	pen.fillStyle = color;
	[...text].forEach((letter, place) => {
		[...(GLYPHS[letter] ?? "")].forEach((row, down) => {
			for (let bit = 0; bit < 3; bit++)
				if (Number(row) & (4 >> bit)) pen.fillRect(Math.round(x) + place * 4 + bit, Math.round(y) + down, 1, 1);
		});
	});
}

/** A round spot without soft edges. */
export function spot(pen: Pen, x: number, y: number, radius: number, high = radius): void {
	for (let row = -Math.floor(high); row <= high; row++) {
		const half = Math.round(radius * Math.sqrt(Math.max(0, 1 - (row / (high + 0.4)) ** 2)));
		pen.fillRect(Math.round(x) - half, Math.round(y) + row, half * 2 + 1, 1);
	}
}

/** From one place to another, `thick` pixels wide. */
export function line(pen: Pen, fromX: number, fromY: number, toX: number, toY: number, thick = 1): void {
	const steps = Math.max(1, Math.ceil(Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY))));
	for (let n = 0; n <= steps; n++)
		pen.fillRect(
			Math.round(fromX + ((toX - fromX) * n) / steps - (thick - 1) / 2),
			Math.round(fromY + ((toY - fromY) * n) / steps - (thick - 1) / 2),
			thick,
			thick,
		);
}

const PATTERN = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** 0 to 1, by the place in a pattern of four by four: mixes two colors where there are only few. */
export const mesh = (x: number, y: number): number => (PATTERN[(y & 3) * 4 + (x & 3)]! + 0.5) / 16;

/** Fills a picture from few colors: which one is at a place says `at`. For a part that is painted once. */
export function texture(
	pen: Pen,
	across: number,
	down: number,
	colors: readonly string[],
	at: (x: number, y: number) => number,
): void {
	if (typeof document === "undefined") {
		for (let y = 0; y < down; y++)
			for (let x = 0; x < across; x++) {
				pen.fillStyle = colors[at(x, y)]!;
				pen.fillRect(x, y, 1, 1);
			}
		return;
	}
	const parts = colors.map((color) => [1, 3, 5].map((from) => Number.parseInt(color.slice(from, from + 2), 16)));
	const picture = pen.createImageData(across, down);
	for (let y = 0, to = 0; y < down; y++)
		for (let x = 0; x < across; x++, to += 4) {
			const [red, green, blue] = parts[at(x, y)]!;
			picture.data[to] = red!;
			picture.data[to + 1] = green!;
			picture.data[to + 2] = blue!;
			picture.data[to + 3] = 255;
		}
	pen.putImageData(picture, 0, 0);
}

/** `steps` colors on the way through `colors`, each of which has its place, 0 to 1. */
export function steps(colors: readonly (readonly [at: number, color: string])[], count: number): string[] {
	return Array.from({ length: count + 1 }, (_, n) => {
		const share = n / count;
		const next = Math.max(
			1,
			colors.findIndex(([at]) => at >= share),
		);
		const [[from, one], [to, other]] = [colors[next - 1]!, colors[next]!];
		return blend(one, other, (share - from) / (to - from));
	});
}

/** From top to bottom through `colors` in few steps, the steps mixed by a pattern. */
export function dithered(
	pen: Pen,
	across: number,
	down: number,
	colors: readonly (readonly [at: number, color: string])[],
	count: number,
): void {
	texture(pen, across, down, steps(colors, count), (x, y) => Math.floor((y / down) * count + mesh(x, y)));
}

/** The look of an old screen over a finished picture: a soft glow, faint lines, and darker corners. */
export function screen(pen: Pen, moment: Moment, size: number, much = 1): void {
	const { width, height, palette } = moment;
	const small = SMALL.get(pen.canvas);
	if (small !== undefined && typeof document !== "undefined") {
		// Laid over itself in a quarter of the pixels, smoothed: what is bright bleeds into its surroundings.
		const soft = SOFT.get(pen.canvas) ?? document.createElement("canvas");
		SOFT.set(pen.canvas, soft);
		soft.width = Math.ceil(small.width / 4);
		soft.height = Math.ceil(small.height / 4);
		soft.getContext("2d")!.drawImage(small, 0, 0, soft.width, soft.height);
		pen.globalAlpha = 0.26 * much;
		pen.drawImage(soft, 0, 0, small.width * size, small.height * size);
		pen.globalAlpha = 1;
	}
	const dark = palette.isDark ? palette.deep : palette.inks[1];
	stamp(pen, moment, "screen", [width, height], (own) => {
		if (size > 1) {
			own.fillStyle = alpha(dark, (palette.isDark ? 0.3 : 0.1) * much);
			for (let y = size - 1; y < height; y += size) own.fillRect(0, y, width, 1);
		}
		const corner = own.createRadialGradient(
			width / 2,
			height / 2,
			height * 0.45,
			width / 2,
			height / 2,
			width * 0.72,
		);
		corner.addColorStop(0, alpha(dark, 0));
		corner.addColorStop(1, alpha(dark, (palette.isDark ? 0.42 : 0.2) * much));
		own.fillStyle = corner;
		own.fillRect(0, 0, width, height);
	});
}

/** A picture kept at its own size, laid down with its foot at a place and as wide as asked, on whole pixels. */
export function sprite(
	pen: Pen,
	moment: Moment,
	name: string,
	size: readonly [number, number],
	paint: (pen: Pen) => void,
	foot: { readonly x: number; readonly y: number; readonly width: number; readonly opacity?: number },
): void {
	const width = Math.max(1, Math.round(foot.width));
	const height = Math.max(1, Math.round((foot.width * size[1]) / size[0]));
	stamp(pen, moment, name, size, paint, {
		x: Math.round(foot.x - width / 2),
		y: Math.round(foot.y) - height,
		width,
		height,
		opacity: foot.opacity ?? 1,
	});
}
