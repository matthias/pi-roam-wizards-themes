// The themes: every text and mark can be read on its ground, and the one a person picks colors all of the page.

import assert from "node:assert/strict";
import { after, it } from "node:test";
import { readPreferenceValue } from "@earendil-works/pi-roam/v1/preferences";
import { DESKTOP } from "@earendil-works/pi-roam/v1/testing";
import { Look } from "../kit/look.ts";
import { THEMES, type Theme } from "../kit/themes.ts";
import { contrast, deepOf, PI_TOKENS, tokensOf } from "../kit/tokens.ts";
import { offeredScenes } from "../plugins/backgrounds/backgrounds.ts";
import { openWorld, type World } from "./world.ts";

let world: World | undefined;
after(() => world?.close());

const pagesOf = (theme: Theme) =>
	theme.ground === undefined
		? { light: theme.light, dark: theme.dark }
		: { ground: theme.ground, deep: deepOf(theme.ground) };

it("keeps every theme readable", () => {
	for (const [name, theme] of Object.entries(THEMES))
		for (const [scheme, colors] of Object.entries(pagesOf(theme))) {
			const tokens = tokensOf(colors, { colored: "ground" in theme });
			const color = (token: string) => tokens[`semantic-color-${token}`]!;
			const reads = (text: string, ground: string, least: number) => {
				const found = contrast(color(text), color(ground));
				assert.ok(found >= least, `${name}, ${scheme}: ${text} on ${ground} is ${found.toFixed(2)}`);
			};
			for (const ground of ["background-canvas", "background-surface", "background-fill-secondary"])
				for (const text of ["text-primary", "text-secondary", "text-link"]) reads(text, ground, 4.5);
			for (const state of ["", "-hover", "-active"])
				reads("text-on-primary-fill", `background-fill-primary${state}`, 4.5);
			reads("border-primary", "background-canvas", 3);
			reads("background-fill-selected", "background-canvas", 3);
		}
});

it("shows Pi's own colors to whoever had picked a theme that is gone", () => {
	for (const value of ["wizards", "emerald", "citron", "halloween"])
		assert.equal(readPreferenceValue(Look, { version: Look.version, value }), "pi");
});

it("colors the page and the apps in it with the theme a person picks, and again at the next visit", async () => {
	world = await openWorld(DESKTOP);
	const { page } = world;
	const js = <T>(code: string) => page.browser.evaluate<T>(code);
	const once = async (what: string, code: string) => {
		for (const end = Date.now() + 20_000; !(await js(code)); await new Promise((done) => setTimeout(done, 100)))
			if (Date.now() > end) throw new Error(`never: ${what}\n${await js("document.body.innerText")}`);
	};
	const canvas = `getComputedStyle(document.body).backgroundColor`;
	/** The app's ground, and that of the main area around it. */
	const grounds = `[".wizards-app", "main main"].map((at) => document.querySelector(at)).map((e) => e && getComputedStyle(e).backgroundColor).join("|")`;
	const path = world.path();

	await page.open(path);
	await once("the app", 'document.querySelector(".wizards-app") !== null');
	const [inside, around] = (await js<string>(grounds)).split("|");
	assert.equal(inside, around);
	assert.notEqual(inside, await js<string>(canvas), "the page is white, not Pi Roam's canvas");
	const card = `getComputedStyle(document.querySelector(".wizards-app")).getPropertyValue("--card")`;
	const plain = await js<string>(card);

	const settings = `${path}?modal=pi.chrome.me/wizards-themes`;
	await page.open(settings);
	const radio = (preference: string, value: string) =>
		`document.querySelector('[data-preference-choice="${preference}"] input[value="${value}"]')`;
	/** A pick before the preferences are read is refused, so it is made until it counts. */
	const pick = (preference: string, value: string, done: string) =>
		once(
			`${value} picked`,
			`(() => {
			const input = ${radio(preference, value)};
			if (input?.checked && ${done}) return true;
			if (input && !input.checked) input.click();
			return false;
		})()`,
		);
	const picture = (name: string) =>
		`getComputedStyle(${radio("wizards.themes.look", name)}.parentElement.querySelector("span")).getPropertyValue("--semantic-color-background-canvas")`;
	const blue = `${canvas} === "rgb(238, 245, 250)"`;
	await once("the cards", `${radio("wizards.themes.look", "pi")} !== null`);
	const painted = (hex: string) =>
		`rgb(${[1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)).join(", ")})`;
	/** What a token is on the page, as `#rrggbb`. */
	const shown = (token: string) => `(() => {
		const pen = document.createElement("canvas").getContext("2d");
		pen.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--${token}");
		pen.fillRect(0, 0, 1, 1);
		return "#" + [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3).map((one) => one.toString(16).padStart(2, "0")).join("");
	})()`;
	for (const [at, scheme] of (["light", "dark"] as const).entries()) {
		await pick("pi.chrome.theme", scheme, `document.documentElement.dataset.colorScheme === "${scheme}"`);
		for (const [token, value] of Object.entries(PI_TOKENS[at]!))
			assert.equal(await js(shown(token)), value, `Pi's ${token}, ${scheme}, is what its card shows`);
		assert.equal(await js(picture("ocean")), THEMES.ocean[scheme].background, `the card of ocean, ${scheme}`);
	}
	await pick("wizards.themes.look", "cobalt", `${canvas} === "${painted(deepOf(THEMES.cobalt.ground).background)}"`);
	await pick("pi.chrome.theme", "light", `${canvas} === "${painted(THEMES.cobalt.ground.background)}"`);
	assert.equal(await js(picture("ocean")), THEMES.ocean.light.background, "light as asked, though cobalt is dark");
	await pick("wizards.themes.look", "ocean", blue);
	await pick("pi.chrome.theme", "system", `document.documentElement.dataset.colorScheme === undefined`);

	await page.open(path);
	await once("the page in blue again", blue);
	await once("the app", 'document.querySelector(".wizards-app") !== null');
	const [insideBlue, aroundBlue] = (await js<string>(grounds)).split("|");
	assert.equal(insideBlue, aroundBlue);
	assert.equal(insideBlue, inside, "white in every light theme");
	assert.notEqual(await js<string>(card), plain, "cards in the tone of the theme");

	// A theme with a colored ground keeps its color in light and dark, and the page's scheme is what the shown tone needs.
	const seen = `[getComputedStyle(document.body).backgroundColor, document.documentElement.dataset.colorScheme].join()`;
	const wear = async (theme: string, asked: "system" | "light" | "dark") => {
		await js(`localStorage.setItem("pi.chrome.remembered-theme", "${asked}")`);
		await js(`document.documentElement.setAttribute("data-wizards-look", "${theme}")`);
		await js(
			asked === "system"
				? "delete document.documentElement.dataset.colorScheme"
				: `document.documentElement.dataset.colorScheme = "${asked}"`,
		);
	};
	const { cobalt, brick } = THEMES;
	for (const asked of ["system", "light"] as const) {
		await wear("cobalt", asked);
		await once(`cobalt, ${asked}`, `${seen} === "${painted(cobalt.ground.background)},dark"`);
		await wear("brick", asked);
		await once(`brick, ${asked}`, `${seen} === "${painted(brick.ground.background)},dark"`);
	}
	for (const [name, { ground }] of Object.entries({ cobalt, brick })) {
		await wear(name, "dark");
		await once(`${name}, dark`, `${seen} === "${painted(deepOf(ground).background)},dark"`);
	}
	await wear("ocean", "system");
	await once("ocean, as the system", `${seen} === "rgb(238, 245, 250),"`);

	// The apps' typefaces and round buttons, on Pi Roam itself.
	const font = `getComputedStyle(document.body).fontFamily`;
	await page.open(path);
	await once(
		"Geist from the start",
		`/Geist/.test(${font}) && [...document.fonts].some(({ family }) => family.includes("Geist"))`,
	);
	await page.open(settings);
	await pick("wizards.themes.style", "pi", `!/Geist/.test(${font})`);
	await page.open(path);
	await once("Pi's own again", `document.querySelector(".wizards-app") !== null && !/Geist/.test(${font})`);
});

it("sets the page into the frame, keeps the collapsed sidebar's icons, and has a menu on it", async () => {
	const { page } = world!;
	const js = <T>(code: string) => page.browser.evaluate<T>(code);
	const once = async (what: string, code: string) => {
		for (const end = Date.now() + 20_000; !(await js(code)); await new Promise((done) => setTimeout(done, 100)))
			if (Date.now() > end) throw new Error(`never: ${what}\n${await js("document.body.innerText")}`);
	};
	const side = `document.querySelector("aside[data-coding-sidebar]")`;
	const width = `${side}.getBoundingClientRect().width`;
	const top = `document.querySelector('[data-coding-app="desktop"] > main').getBoundingClientRect().top`;
	const menu = `document.querySelector("[data-wizards-bar-menu]")`;
	/** Opens the menu, then Themes in it. */
	const deeper = `(document.querySelector('[data-wizards-bar-menu] [data-wizards-pick="themes"]') ?? { click: () => ${side}.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 20, clientY: 500 })) }).click()`;
	/** Asks for the menu and picks from it until `done` holds: a pick before the preferences are read is refused. */
	const pick = (what: string, done: string) =>
		once(
			`${what} picked`,
			`(() => {
			if (${done}) return true;
			const item = document.querySelector('[data-wizards-pick="${what}"]');
			if (item) item.click();
			else ${deeper};
			return false;
		})()`,
		);

	/** The same for one of the choices in it. */
	const choose = (preference: string, value: string, done: string) =>
		once(
			`${value} chosen`,
			`(() => {
			if (${done}) return true;
			const name = "${preference.includes(".") ? preference : `wizards.themes.${preference}`}";
			const input = document.querySelector(':is([data-wizards-bar-menu], [data-wizards-flyout]) [data-preference-choice="' + name + '"] input[value="${value}"]');
			const row = document.querySelector('[data-wizards-pick="${preference}"]');
			if (input) input.click();
			else if (row) row.click();
			else ${deeper};
			return false;
		})()`,
		);
	const leave = () =>
		js(`document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`);

	await page.open(world!.path());
	await once("the app", `document.querySelector(".wizards-app") !== null && ${side} !== null`);
	assert.equal(await js(top), 0, "Pi's own frame, as picked before");
	await choose("style", "rounded", `${top} === 8`);
	assert.equal(await js(`${menu} !== null`), true, "the menu stays open");
	const beside = `document.querySelector(":is([data-wizards-flyout=style], [data-wizards-flyout=background])")`;
	const themes = `document.querySelector("[data-wizards-flyout=themes]")`;
	assert.equal(
		await js(`[${menu}, ${themes}].flatMap((menu) => [...menu.querySelectorAll("*")].filter((one) =>
			one.getBoundingClientRect().right > menu.getBoundingClientRect().right)).length`),
		0,
		"nothing goes over the menu's edge",
	);
	await leave();
	await once("only the choice of styles closed", `${beside} === null && ${themes} !== null`);
	const key = (name: string) =>
		js<string>(`(() => {
			document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "${name}", bubbles: true, cancelable: true }));
			return document.activeElement.dataset.wizardsPick ?? document.activeElement.name ?? "";
		})()`);
	await js(`document.querySelector("[data-wizards-pick=background]").focus()`);
	assert.equal(await key("ArrowDown"), "font");
	assert.equal(await key("ArrowUp"), "background");
	assert.equal(await key("ArrowUp"), "style");
	await key("ArrowRight");
	await once("the styles again", `${beside}?.contains(document.activeElement)`);
	await key("ArrowLeft");
	await once("back among the themes", `${beside} === null && document.activeElement.dataset.wizardsPick === "style"`);
	await key("ArrowLeft");
	await once("back in the menu", `${themes} === null && document.activeElement.dataset.wizardsPick === "themes"`);
	await leave();
	await once("the menu closed", `${menu} === null`);
	assert.ok((await js<number>(width)) > 200);

	await js(`${side}.querySelector("[data-coding-rail-collapse]").click()`);
	await once("a narrow sidebar", `${width} < 80`);
	const icon = `${side}.querySelector("[data-coding-thing][data-active]").closest("[data-coding-item]").querySelector("svg")`;
	await once("the icon of the open app", `${icon}.checkVisibility({ contentVisibilityAuto: true })`);
	await once(
		"its name beside it",
		`(${icon}.dispatchEvent(new PointerEvent("pointerover", { bubbles: true })), document.querySelector("[data-wizards-hint]")?.textContent.includes("First page"))`,
	);

	// A chat brings no icon: it gets one, and keeps its row. What the archive says has no room.
	const chat = await js<string>(`(() => {
		const row = document.querySelector("[data-coding-thing][data-active]").closest("li").cloneNode(true);
		row.dataset.codingItemOf = "session";
		row.firstElementChild.firstElementChild.remove();
		document.querySelector("[data-coding-places] ul").append(row);
		const { display, width } = getComputedStyle(row.firstElementChild, "::before");
		const found = [getComputedStyle(row).display !== "none", display, Number.parseFloat(width) > 0].join();
		row.remove();
		return found;
	})()`);
	assert.equal(chat, "true,block,true");
	await js(`document.querySelector("[data-coding-archive-fold]").click()`);
	const note = `document.querySelector("[data-coding-archive-note]")`;
	await once("the archive's note", `${note} !== null`);
	assert.equal(await js(`${note}.checkVisibility()`), false);
	await js(`document.querySelector("[data-coding-archive-fold]").click()`);

	await page.open(world!.path());
	await once("the same at the next visit", `${side} !== null && ${top} === 8 && ${width} < 80`);
	await choose("pi.chrome.theme", "dark", `document.documentElement.dataset.colorScheme === "dark"`);
	await choose(
		"background",
		"sea",
		`document.querySelector("canvas[data-wizards-scene]")?.dataset.wizardsScene === "sea"`,
	);
	assert.equal(
		await js(`${beside}.querySelectorAll("canvas").length`),
		offeredScenes().length,
		"every background as a picture",
	);
	assert.equal(await js(`document.querySelector("[data-font-step]")`), null, "the size is in the settings alone");
	// The sidebar is a sheet of its own over a background, as far from the window's edge as the page.
	const sheets = await js<string>(
		`[${side}, ${side}.parentElement.querySelector(":scope > main")].map((e) => [e.getBoundingClientRect().top, innerHeight - e.getBoundingClientRect().bottom, getComputedStyle(e).borderRadius].join()).join("|")`,
	);
	assert.equal(sheets.split("|")[0], sheets.split("|")[1]);
	assert.equal(await js(`${side}.getBoundingClientRect().left`), 8);
	await choose("background", "off", `document.querySelector("canvas[data-wizards-scene]") === null`);
	assert.equal(await js(`${side}.getBoundingClientRect().left`), 0, "without one it stays as it was");

	/** Leads to the settings, so it is pressed once. */
	const go = (what: string) =>
		once(
			what,
			`(document.querySelector('[data-wizards-pick="${what}"]')?.click(), location.search.includes("modal=pi.chrome.me"))`,
		);
	await go("make");
	await once("the form", `document.querySelector("[data-background-maker]") !== null`);
	await once("the menu gone and the address as before", `${menu} === null && !location.search.includes("/make")`);
	await js("history.back()");
	await once("the settings closed", `!location.search.includes("modal=")`);
	await pick("themes", `${themes} !== null`);
	await go("all");
	await once(
		"the settings",
		`document.querySelector('[role="dialog"] [data-wizards-open="font"]') !== null && ${menu} === null`,
	);
	const inSettings = (mark: string) => `document.querySelector('[role="dialog"] ${mark}')`;
	await once("the backgrounds on the same page", `${inSettings('[data-wizards-open="background"]')} !== null`);
	assert.equal(await js(`${inSettings('[data-me-section="wizards-backgrounds"]')}.offsetWidth`), 0, "and not twice");
});

it("dresses a page whose head did not, or did it as an older version", async () => {
	const { page } = world!;
	const js = <T>(code: string) => page.browser.evaluate<T>(code);
	const accent = `getComputedStyle(document.documentElement).getPropertyValue("--semantic-color-background-canvas")`;
	const sheets = "document.adoptedStyleSheets.length";
	const seen = async () => {
		for (const end = Date.now() + 20_000; !(await js(`document.querySelector(".wizards-app") !== null`)); )
			if (Date.now() > end) throw new Error("never: the app");
		return [await js(accent), await js(sheets), await js("getComputedStyle(document.body).fontFamily")].join();
	};
	await page.open(world!.path());
	const right = await seen();
	for (const without of [
		// Kept from before the plugin was there.
		"head.undress(); delete window[name];",
		// Another version's, which is taken off.
		"head.version = 0;",
	]) {
		const { identifier } = (await page.browser.call("Page.addScriptToEvaluateOnNewDocument", {
			source: `(() => {
				const name = Symbol.for("wizards.themes.dressed");
				Object.defineProperty(window, name, { configurable: true, set(head) {
					Object.defineProperty(window, name, { configurable: true, writable: true, value: head });
					for (const one of ["look", "shape"]) document.documentElement.removeAttribute("data-wizards-" + one);
					${without}
				} });
			})()`,
		})) as { identifier: string };
		await page.open(world!.path());
		assert.equal(await seen(), right, without);
		await page.browser.call("Page.removeScriptToEvaluateOnNewDocument", { identifier });
	}
});

it("wears a person's own colors, font, size and background, and all of it again at the next visit", async () => {
	world ??= await openWorld(DESKTOP);
	const { page } = world;
	const js = <T>(code: string) => page.browser.evaluate<T>(code);
	const once = async (what: string, code: string) => {
		for (const end = Date.now() + 20_000; !(await js(code)); await new Promise((done) => setTimeout(done, 100)))
			if (Date.now() > end) throw new Error(`never: ${what}\n${await js("document.body.innerText")}`);
	};
	const pick = (preference: string, value: string, done: string) =>
		once(
			`${value} picked`,
			`(() => {
			const input = document.querySelector('[data-preference-choice="wizards.themes.${preference}"] input[value="${value}"]');
			if (input?.checked && ${done}) return true;
			if (input && !input.checked) input.click();
			return false;
		})()`,
		);
	const write = (field: string, text: string) =>
		js(`(() => {
		const input = document.querySelector(${JSON.stringify(field)});
		Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, ${JSON.stringify(text)});
		input.dispatchEvent(new Event("input", { bubbles: true }));
	})()`);
	const press = (mark: string) => once(mark, `(document.querySelector("[${mark}]")?.click(), true)`);
	const root = "document.documentElement";
	const token = (name: string) => `getComputedStyle(${root}).getPropertyValue("--semantic-color-${name}")`;
	const scene = `document.querySelector("canvas[data-wizards-scene]")`;
	const written = '[data-color-field="Background color"] input:not([type="color"])';
	const mine = `document.querySelectorAll('[data-preference-choice="wizards.themes.background"] input').length`;
	const settings = `${world.path()}?modal=pi.chrome.me/wizards-themes`;
	const backgrounds = `${world.path()}?modal=pi.chrome.me/wizards-backgrounds`;

	await page.open(backgrounds);
	await once("the cards", `${mine} > 0`);
	assert.equal(await js(`${scene} === null`), true, "no background until one is chosen");
	const shipped = await js<number>(mine);
	await page.open(settings);
	await once(
		"light",
		`(document.querySelector('[data-preference-choice="pi.chrome.theme"] input[value="light"]')?.click(), ${root}.dataset.colorScheme === "light")`,
	);
	await pick("look", "own", `document.querySelector('${written}') !== null`);
	await write(written, "hsl(150, 50%, 12%)");
	await once("the page in it", `${token("background-canvas")} === "#0f2e1f"`);
	await once("a dark page", `${root}.dataset.colorScheme === "dark"`);
	await write(written, "green-ish");
	await once(
		"what a color looks like",
		`document.querySelector('${written}').getAttribute("aria-invalid") === "true"`,
	);
	assert.equal(await js(token("background-canvas")), "#0f2e1f", "what is no color changes nothing");

	const size = `Number.parseFloat(getComputedStyle(${root}).fontSize)`;
	const before = await js<number>(size);
	assert.equal(await js(`document.querySelector('[data-preference-choice="wizards.themes.font"]')`), null, "folded");
	await press("data-wizards-open='font'");
	await pick("font-size", "125", `Math.abs(${size} - ${before * 1.25}) < 0.1`);
	await pick("font", "fira-mono", `getComputedStyle(document.body).fontFamily.includes("Fira Mono")`);
	assert.equal(await js(`getComputedStyle(document.body).fontSizeAdjust`), "0.506", "letters as large as Pi's");
	await once("its file", `document.fonts.check('16px "Fira Mono"')`);

	await page.open(backgrounds);
	await pick("background", "waves", `${scene}?.dataset.wizardsScene === "waves"`);
	assert.equal(await js(`getComputedStyle(${scene}).pointerEvents`), "none");
	await press("data-background-make");
	await once("the form", `document.querySelector("[data-background-maker]") !== null`);
	await js(`document.querySelector('[data-background-maker] input[value="pixels"]').click()`);
	await press("data-background-save");
	await once("the own one, chosen", `${mine} === ${shipped + 1} && ${scene}?.dataset.wizardsScene === "pixels"`);

	await page.open(backgrounds);
	await once("the background again", `${scene}?.dataset.wizardsScene === "pixels"`);
	assert.equal(await js(token("background-canvas")), "#0f2e1f");
	assert.ok(Math.abs((await js<number>(size)) - before * 1.25) < 0.1);
	await once("the own one", `${mine} === ${shipped + 1}`);
	await press("data-background-edit");
	await once("the form", `document.querySelector("[data-background-remove]") !== null`);
	await press("data-background-remove");
	await once(
		"gone",
		`([...document.querySelectorAll("button")].filter((one) => one.textContent.trim() === "Delete").at(-1)?.click(), ${mine} === ${shipped} && ${scene} === null)`,
	);
	await page.open(settings);
	await pick("look", "contrast", `${root}.dataset.wizardsLook === "contrast"`);
	await pick("style", "pixel", `${root}.dataset.wizardsShape === "pixel"`);
});
