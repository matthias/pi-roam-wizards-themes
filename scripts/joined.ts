// The plugin as people get it: Themes with Sidebar, Avatar and Backgrounds as folders in it, and one copy of what they
// share: node scripts/joined.ts <folder>
// Without npm a repository is one plugin for Pi Roam, and its Mac app has no npm.

import { cpSync, existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const PARTS = ["sidebar", "avatar", "backgrounds"];
const PLUGINS = fileURLToPath(new URL("../plugins/", import.meta.url));
/** What a part has only as a plugin of its own. */
const OWN = ["kit", "plugin.json", "LICENSE", "README.md", "CHANGELOG.md"];

export function joinPlugins(to: string): void {
	if (existsSync(to)) throw new Error(`${to} is there already`);
	cpSync(join(PLUGINS, "themes"), to, { recursive: true, dereference: true });
	for (const part of PARTS) {
		cpSync(join(PLUGINS, part), join(to, part), { recursive: true, dereference: true });
		for (const file of OWN) rmSync(join(to, part, file), { recursive: true, force: true });
		for (const file of readdirSync(join(to, part), { recursive: true, encoding: "utf8" }))
			if (/\.tsx?$/.test(file)) liftKit(join(to, part, file));
	}
	for (const [name, extension] of [
		["server", ".ts"],
		["web", ".tsx"],
	] as const) {
		const file = `${name}${extension}`;
		renameSync(join(to, file), join(to, `themes-${file}`));
		const from = [["themes", `./themes-${file}`], ...PARTS.map((part) => [part, `./${part}/${file}`])];
		const lines = [
			`// The ${name} side of all parts, written by scripts/joined.ts in the source.`,
			"",
			`import { together } from "./kit/together.ts";`,
			...from.map(([part, path]) => `import ${part} from "${path}";`),
			"",
			`export default together([${from.map(([part]) => part).join(", ")}]);`,
			"",
		];
		writeFileSync(join(to, file), lines.join("\n"));
	}
}

/** `kit` is one folder further up than it was for the part alone. */
function liftKit(file: string): void {
	const lifted = readFileSync(file, "utf8").replaceAll(
		/(["'])(\.\/|(?:\.\.\/)+)kit\//g,
		(_, quote: string, up: string) => `${quote}${up === "./" ? "../" : `../${up}`}kit/`,
	);
	writeFileSync(file, lifted);
}

const [to] = process.argv.slice(2);
if (to && process.argv[1] === fileURLToPath(import.meta.url)) joinPlugins(to);
