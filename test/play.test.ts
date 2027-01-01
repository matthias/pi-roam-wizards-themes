// The play mode: "pi" starts it and Escape ends it. The page behind hears nothing meanwhile, and is given back whole.

import assert from "node:assert/strict";
import { after, it } from "node:test";
import { DESKTOP } from "@earendil-works/pi-roam/v1/testing";
import { openWorld, type World } from "./world.ts";

let world: World | undefined;
after(() => world?.close());

const LAYER = `document.querySelector("[data-wizards-play]")`;
const FIELD = `document.querySelector(".wizards-app input")`;
const SETTINGS = "?modal=pi.chrome.me/wizards-backgrounds";
const LEFT = "[document.adoptedStyleSheets.length, document.body.children.length, CSS.highlights.size].join()";

it("starts with pi, leaves the page alone, and is gone after Escape", async () => {
	world = await openWorld(DESKTOP);
	const { browser } = world.page;
	const js = <T>(code: string) => browser.evaluate<T>(code);
	const rest = (time: number) => new Promise((done) => setTimeout(done, time));
	const once = async (what: string, code: string) => {
		for (const end = Date.now() + 20_000; !(await js(code)); await rest(50))
			if (Date.now() > end) throw new Error(`never: ${what}`);
	};
	const key = async (name: string, modifiers = 0) => {
		const text = name.length === 1 ? { text: name } : {};
		const code = name === " " ? "Space" : /^[a-z]$/.test(name) ? `Key${name.toUpperCase()}` : name;
		await browser.call("Input.dispatchKeyEvent", { type: "keyDown", key: name, code, modifiers, ...text });
		await browser.call("Input.dispatchKeyEvent", { type: "keyUp", key: name, code, modifiers });
	};
	const isOn = () => js<boolean>(`${LAYER} !== null`);
	const word = async () => {
		await key("p");
		await key("i");
	};
	const start = async () => {
		await js("document.activeElement.blur()");
		await word();
		await once("the play mode", `${LAYER} !== null`);
	};
	const ended = (what: string) => once(what, `${LAYER} === null`);

	await world.page.open(world.path());
	await once("the app", `${FIELD} !== null && document.querySelector("aside[data-coding-sidebar]") !== null`);
	await js("document.activeElement.blur()");
	await word();
	await rest(300);
	assert.equal(await isOn(), false, "nothing to play without a background");
	/** Picks a background in the settings. */
	const pick = async (background: string) => {
		const choice = `document.querySelector('[data-preference-choice="wizards.themes.background"] input[value="${background}"]')`;
		await world!.page.open(`${world!.path()}${SETTINGS}`);
		// A pick before the preferences are read is taken back.
		await once("the choice", `(${choice}?.checked || ${choice}?.click(), ${choice}?.checked === true)`);
		await once("the background", `document.querySelector('[data-wizards-scene="${background}"]') !== null`);
		await world!.page.open(world!.path());
		await once("the app over it", `${FIELD} !== null && document.querySelector("[data-wizards-scene]") !== null`);
		await js("document.activeElement.blur()");
	};
	await pick("lines");
	await word();
	await rest(300);
	assert.equal(await isOn(), false, "nor over a background without a game");
	for (const background of ["road", "reef"]) {
		await pick(background);
		await start();
		assert.equal(await js(`${LAYER}.dataset.wizardsPlay`), background);
		for (const x of [500, 700]) {
			await browser.call("Input.dispatchMouseEvent", { type: "mouseMoved", x, y: 620 });
			for (const type of ["mousePressed", "mouseReleased"])
				await browser.call("Input.dispatchMouseEvent", { type, x, y: 620, button: "left", clickCount: 1 });
			await rest(300);
		}
		await once(
			`something drawn over ${background}`,
			`${LAYER}.querySelector("canvas").getContext("2d").getImageData(0, 0, 9999, 9999).data.some((one) => one > 0)`,
		);
		await key("Escape");
		await ended(`the end over ${background}`);
	}
	await pick("arcade");
	await start();
	assert.equal(await js(`${LAYER}.dataset.wizardsPlay`), "arcade", "the game of the background");
	assert.equal(await js(`${LAYER}.textContent`), "← → Space · Esc", "says which keys there are");
	await key("Escape");
	await ended("the end");

	await js(`${FIELD}.focus()`);
	await word();
	await rest(200);
	assert.equal(await isOn(), false, "not from a text field");
	assert.equal(await js(`${FIELD}.value`), "pi");
	await js("document.activeElement.blur()");
	await key("p");
	await rest(500);
	await key("i");
	await key("p", 1);
	await key("i", 1);
	await rest(200);
	assert.equal(await isOn(), false, "too slow, or with Alt");
	for (const [what, tag, role] of [
		["a closed pick list", "button", "combobox"],
		["a list", "div", "listbox"],
		["an option", "div", "option"],
		["a menu", "div", "menu"],
		["an item of one", "div", "menuitemradio"],
		["a tree", "div", "tree"],
		["a native list", "select", ""],
	] as const) {
		await js(`(() => {
			const one = document.createElement("${tag}");
			one.id = "chooses";
			if ("${role}") one.setAttribute("role", "${role}");
			one.tabIndex = 0;
			document.body.append(one);
			one.focus();
		})()`);
		await word();
		await rest(120);
		await js(`document.getElementById("chooses").remove()`);
		assert.equal(await isOn(), false, `not from ${what}`);
	}
	await js(`document.body.insertAdjacentHTML("beforeend", '<div id="chooses" role="dialog">Open</div>')`);
	await word();
	await rest(120);
	await js(`document.getElementById("chooses").remove()`);
	assert.equal(await isOn(), false, "not while something is open");

	// Nothing in the page notices what is pressed while it runs.
	const mouse = (type: string, at: { x: number; y: number }, more = {}) =>
		browser.call("Input.dispatchMouseEvent", { type, ...at, ...more });
	const click = async (at: { x: number; y: number }, button = "left") => {
		await mouse("mouseMoved", at);
		for (const type of ["mousePressed", "mouseReleased"]) await mouse(type, at, { button, clickCount: 1 });
	};
	const middleOf = (target: string) =>
		js<{ x: number; y: number }>(`(() => {
			const { x, y, width, height } = ${target}.getBoundingClientRect();
			return { x: x + width / 2, y: y + height / 2 };
		})()`);
	const collapse = `document.querySelector("aside[data-coding-sidebar] [data-coding-rail-collapse]")`;
	const link = `document.querySelector("aside[data-coding-sidebar] a[href]")`;
	const places = [await middleOf(collapse), await middleOf(link), await middleOf(FIELD)];
	await js(`(() => {
		window.noticed = [];
		const types = ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "contextmenu", "wheel", "keydown", "keyup",
			"input", "focusin", "focusout", "dragstart", "drop"];
		for (const type of types) document.addEventListener(type, ({ key }) => noticed.push(key ? type + " " + key : type), true);
	})()`);
	const state = `JSON.stringify([location.href, document.activeElement.outerHTML.slice(0, 80),
		document.querySelector("aside[data-coding-sidebar]").getBoundingClientRect().width, ${FIELD}.value,
		document.querySelectorAll('[role="dialog"], [role="menu"], [role="listbox"]').length])`;
	await js(`${collapse}.focus()`);
	// The page has a tip for what is focused.
	await rest(1000);
	const before = await js<string>(LEFT);
	await word();
	await once("the play mode over a focused button", `${LAYER} !== null`);
	const was = await js<string>(state);
	await js("noticed.length = 0");
	for (const place of places) {
		await click(place);
		await click(place, "right");
	}
	await mouse("mouseWheel", places[0]!, { deltaX: 0, deltaY: 200 });
	await mouse("mouseMoved", places[1]!);
	await mouse("mousePressed", places[1]!, { button: "left", clickCount: 1 });
	await mouse("mouseMoved", places[2]!, { button: "left" });
	await mouse("mouseReleased", places[2]!, { button: "left", clickCount: 1 });
	for (const name of ["Enter", " ", "Tab", "ArrowDown", "ArrowLeft", "ArrowRight", "a", "d", "n", "/"])
		await key(name);
	for (const modifier of [2, 4]) await key("k", modifier);
	await rest(300);
	assert.deepEqual(await js("noticed"), [], "nothing in the page hears of it");
	assert.equal(await js(state), was, "and nothing in it has changed");
	await once(
		"something drawn",
		`${LAYER}.querySelector("canvas").getContext("2d").getImageData(0, 0, 9999, 9999).data.some((one) => one > 0)`,
	);
	await key("Escape");
	await ended("the end by Escape");
	assert.deepEqual(await js("noticed"), [], "that Escape is the play mode's own");
	assert.equal(await js(state), was, "the focus is where it was");
	assert.equal(await js(LEFT), before, "nothing is left");

	// Then the page is as it was: it hears everything again.
	await key("Escape");
	assert.ok((await js<string[]>("noticed")).includes("keydown Escape"));
	await click(places[2]!);
	assert.equal(await js(`document.activeElement === ${FIELD}`), true, "a click reaches the page again");
	await key("x");
	assert.equal(await js(`${FIELD}.value.endsWith("x")`), true, "and so do keys");

	// It gives the page back whenever that may need the person.
	for (const [what, html] of [
		["a dialog", '<div id="asks" role="dialog">Open</div>'],
		["a request", '<div id="asks" data-reveal-border=""><button>Allow</button></div>'],
	] as const) {
		await start();
		await js(`document.body.insertAdjacentHTML("beforeend", '${html}')`);
		await ended(`the end by ${what}`);
		await word();
		await rest(300);
		assert.equal(await isOn(), false, `none starts over ${what}`);
		await js(`document.getElementById("asks").remove()`);
	}
	await start();
	await js(`history.pushState(null, "", location.href + "#elsewhere")`);
	await ended("the end by another page");
	await start();
	await js(`CanvasRenderingContext2D.prototype.kept = CanvasRenderingContext2D.prototype.clearRect;
		CanvasRenderingContext2D.prototype.clearRect = () => { throw new Error("broken"); }`);
	await ended("the end by an error");
	await js("CanvasRenderingContext2D.prototype.clearRect = CanvasRenderingContext2D.prototype.kept");
	await start();
	await browser.call("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [places[0]] });
	await browser.call("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
	await ended("the end by a touch");

	await start();
	await word();
	await ended("the end by the same word");
	await start();
	const motion = { features: [{ name: "prefers-reduced-motion", value: "reduce" }] };
	await browser.call("Emulation.setEmulatedMedia", motion);
	await ended("the end when motion is not wanted");
	await word();
	await rest(200);
	assert.equal(await isOn(), false, "and no start");
});
