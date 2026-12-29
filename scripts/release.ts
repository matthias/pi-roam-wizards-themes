// A release, step by step; RELEASING.md says when and in which order. The same file is in all three repositories.
//   node scripts/release.ts            the next release's notes, and commits that changed a plugin without an entry
//   node scripts/release.ts check      every changelog can be read and every version is the same
//   node scripts/release.ts cut [patch|minor|major]   version and changelogs, as one commit on release/v…; pushes nothing
//   node scripts/release.ts tag        after the merge: tags main on GitHub, which starts the release there
//   node scripts/release.ts notes 0.2.0               the notes of a version
//   node scripts/release.ts publish [--stage] [--dry-run]   packs, then npm; with --stage a person still approves on npm

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
/** The sections of a release, in this order. */
const SECTIONS = ["Breaking", "New", "Changed", "Fixed"];
const UNRELEASED = "Unreleased";
const NOTHING = "Nothing new here.";

const read = (file: string): string => readFileSync(join(ROOT, file), "utf8");
// biome-ignore lint/suspicious/noExplicitAny: package files, read where their fields are known
const json = (file: string): any => JSON.parse(read(file));
const git = (...args: string[]): string => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();
const there = (ref: string): boolean => {
	try {
		git("rev-parse", "--quiet", "--verify", ref);
		return true;
	} catch {
		return false;
	}
};
function stop(why: string): never {
	console.error(why);
	process.exit(1);
}

const version: string = json("package.json").version;
/** Every plugin; those people choose have a README, and only they have a changelog. */
const all = readdirSync(join(ROOT, "plugins")).filter((name) => existsSync(join(ROOT, "plugins", name, "plugin.json")));
const plugins = all.filter((name) => existsSync(join(ROOT, "plugins", name, "README.md")));
const changelog = (plugin: string): string => `plugins/${plugin}/CHANGELOG.md`;
const title = (plugin: string): string => json(`plugins/${plugin}/plugin.json`).title;

type Entries = Map<string, string[]>;

/** What `file` says under each version's heading, the newest first. */
function releases(file: string): Map<string, Entries> {
	const found = new Map<string, Entries>();
	let entries: Entries | undefined;
	let list: string[] | undefined;
	for (const [at, line] of read(file).split("\n").entries()) {
		const wrong = (what: string): never => stop(`${file}:${at + 1}: ${what}`);
		if (line.trim() === "" || line === "# Changelog" || line === NOTHING) continue;
		const release = /^## \[(Unreleased|\d+\.\d+\.\d+)\](?: - \d{4}-\d\d-\d\d)?$/.exec(line)?.[1];
		const section = /^### (.+)$/.exec(line)?.[1];
		if (release !== undefined) {
			if (found.has(release)) wrong(`${release} is there twice`);
			if (release === UNRELEASED && found.size > 0) wrong(`${UNRELEASED} comes first`);
			entries = new Map();
			list = undefined;
			found.set(release, entries);
		} else if (section !== undefined && entries !== undefined) {
			if (!SECTIONS.includes(section)) wrong(`"${section}" is none of ${SECTIONS.join(", ")}`);
			if (entries.has(section)) wrong(`"${section}" is there twice`);
			list = [];
			entries.set(section, list);
		} else if (line.startsWith("- ") && list !== undefined) list.push(line.slice(2));
		else wrong("an entry is one line that starts with “- ”, below a section");
	}
	return found;
}

/** The notes of a release over all plugins; what several say in the same words is there once, with their names. */
function notes(of: string): string {
	const by = new Map(plugins.map((plugin) => [plugin, releases(changelog(plugin)).get(of)]));
	const parts: string[] = [];
	for (const section of SECTIONS) {
		const said = new Map<string, string[]>();
		for (const [plugin, entries] of by)
			for (const entry of entries?.get(section) ?? []) said.set(entry, [...(said.get(entry) ?? []), title(plugin)]);
		if (said.size === 0) continue;
		const lines = [...said].map(([entry, names]) =>
			plugins.length === 1
				? `- ${entry}`
				: `- **${names.length === plugins.length ? "All" : names.join(", ")}**: ${entry}`,
		);
		parts.push(`### ${section}\n\n${lines.join("\n")}`);
	}
	return parts.join("\n\n");
}

/** Commits since the last release that changed a plugin and not its changelog. */
function silent(): string[] {
	if (!there(`v${version}`)) return [];
	const found: string[] = [];
	for (const line of git("log", "--no-merges", "--format=%h %s", `v${version}..HEAD`).split("\n").filter(Boolean)) {
		const files = git("show", "--name-only", "--format=", line.split(" ", 1)[0]!).split("\n");
		const touched = files.some(
			(file) => /^(plugins|ui|kit|logic|host|starters)\//.test(file) && !/\/test\/|\.md$/.test(file),
		);
		if (touched && !files.some((file) => file.endsWith("/CHANGELOG.md"))) found.push(line);
	}
	return found;
}

function check(): void {
	for (const plugin of all) {
		const has: string = json(`plugins/${plugin}/plugin.json`).version;
		if (has !== version) stop(`plugins/${plugin}/plugin.json is ${has}, package.json ${version}`);
	}
	const lock = json("package-lock.json");
	if (lock.version !== version || lock.packages[""].version !== version)
		stop(`package-lock.json is not ${version}: npm install --package-lock-only`);
	for (const plugin of plugins) {
		if (!existsSync(join(ROOT, changelog(plugin)))) stop(`${changelog(plugin)} is missing`);
		const found = releases(changelog(plugin));
		// Pi shows what is new since the version a person had, so each has a heading, also without news.
		if (there(`v${version}`) && !found.has(version)) stop(`${changelog(plugin)} has no ${version}`);
	}
}

function next(level: string | undefined): string {
	const first = !there(`v${version}`);
	if (level === undefined) {
		if (first) return version;
		level = /^### (Breaking|New)$/m.test(notes(UNRELEASED)) ? "minor" : "patch";
	}
	const [major = 0, minor = 0, patch = 0] = version.split(".").map(Number);
	if (level === "major") return `${major + 1}.0.0`;
	if (level === "minor") return `${major}.${minor + 1}.0`;
	if (level === "patch") return `${major}.${minor}.${patch + 1}`;
	return stop("patch, minor or major");
}

function cut(level: string | undefined): void {
	check();
	if (git("status", "--porcelain") !== "") stop("There are changes that aren't committed.");
	if (notes(UNRELEASED) === "") stop("Nothing to release: no changelog has entries under Unreleased.");
	if (there("refs/remotes/origin/main")) {
		git("fetch", "--quiet", "--tags", "origin", "main");
		if (git("rev-parse", "HEAD") !== git("rev-parse", "origin/main")) stop("A release starts from GitHub's main.");
	}
	const to = next(level);
	if (there(`v${to}`)) stop(`v${to} is there already.`);
	git("switch", "--quiet", "--create", `release/v${to}`);
	const files = ["package.json", "package-lock.json", ...all.map((plugin) => `plugins/${plugin}/plugin.json`)];
	for (const file of files) {
		// The lock says it twice at its top, for the file and for the package.
		let left = file === "package-lock.json" ? 2 : 1;
		const text = read(file).replaceAll(`"version": "${version}"`, (was) => (left-- > 0 ? `"version": "${to}"` : was));
		writeFileSync(join(ROOT, file), text);
	}
	const heading = `## [${to}] - ${new Date().toLocaleDateString("sv")}`;
	for (const plugin of plugins) {
		const text = read(changelog(plugin));
		const said = [...(releases(changelog(plugin)).get(UNRELEASED)?.values() ?? [])].some((list) => list.length > 0);
		writeFileSync(
			join(ROOT, changelog(plugin)),
			said
				? text.replace(`## [${UNRELEASED}]`, heading)
				: `${text
						.replace(/^# Changelog\n+(?:## \[Unreleased\]\n*)?/, `# Changelog\n\n${heading}\n\n${NOTHING}\n\n`)
						.trimEnd()}\n`,
		);
	}
	git("add", ...files, ...plugins.map(changelog));
	git("commit", "--quiet", "--message", `chore(release): v${to}`);
	console.log(`${notes(to)}\n\nv${to} is a commit on release/v${to}. Nothing is pushed.`);
}

function tag(): void {
	git("fetch", "--quiet", "--tags", "origin", "main");
	const to: string = JSON.parse(git("show", "origin/main:package.json")).version;
	const subject = git("log", "-1", "--format=%s", "origin/main");
	if (!subject.startsWith(`chore(release): v${to}`)) stop(`GitHub's main ends with “${subject}”, not with a release.`);
	if (there(`v${to}`)) stop(`v${to} is there already.`);
	git("tag", "--annotate", `v${to}`, "--message", `v${to}`, "origin/main");
	git("push", "--quiet", "origin", `v${to}`);
	console.log(`v${to} is tagged and pushed.`);
}

function publish(options: string[]): void {
	check();
	for (const plugin of plugins)
		if (releases(changelog(plugin)).has(UNRELEASED)) stop(`${changelog(plugin)} has entries that aren't released.`);
	const stage = options.includes("--stage");
	let folders = [ROOT];
	if (json("package.json").scripts.pack !== undefined) {
		const packed = join(ROOT, ".data/packages");
		rmSync(packed, { recursive: true, force: true });
		execFileSync("npm", ["run", "--silent", "pack"], { cwd: ROOT, stdio: "inherit" });
		// Setup installs the others, so it goes last.
		const names = readdirSync(packed).sort((a, b) => Number(a === "setup") - Number(b === "setup"));
		folders = names.map((name) => join(packed, name));
	}
	for (const folder of folders)
		execFileSync(
			"npm",
			[
				...(stage ? ["stage"] : []),
				"publish",
				"--access",
				"public",
				...(options.includes("--dry-run") ? ["--dry-run"] : []),
			],
			{ cwd: folder, stdio: "inherit" },
		);
}

const [command, ...rest] = process.argv.slice(2);
if (command === "check") check();
else if (command === "cut") cut(rest[0]);
else if (command === "tag") tag();
else if (command === "notes") console.log(notes(rest[0] ?? UNRELEASED));
else if (command === "publish") publish(rest);
else if (command === undefined) {
	console.log(notes(UNRELEASED) || "No entries.");
	const missing = silent();
	if (missing.length > 0) console.log(`\nWithout an entry:\n${missing.join("\n")}`);
} else stop("check, cut, tag, notes or publish; RELEASING.md");
