// The game over the sky: what the whale opens in the page, and what it must never press.

import assert from "node:assert/strict";
import { after, it } from "node:test";
import { DESKTOP } from "@earendil-works/pi-roam/v1/testing";
import { openWorld, type World } from "./world.ts";

let world: World | undefined;
after(() => world?.close());

const LAYER = `document.querySelector("[data-wizards-play]")`;
/** How many times as far as it is pulled the whale leaps. */
const TIMES = 4.4;

it("opens a link or a tab it lands on, and presses nothing else", async () => {
	world = await openWorld(DESKTOP);
	const { browser } = world.page;
	const js = <T>(code: string) => browser.evaluate<T>(code);
	const rest = (time: number) => new Promise((done) => setTimeout(done, time));
	const once = async (what: string, code: string) => {
		for (const end = Date.now() + 20_000; !(await js(code)); await rest(50))
			if (Date.now() > end) throw new Error(`never: ${what}`);
	};
	const key = async (name: string) => {
		const text = name.length === 1 ? { text: name } : {};
		for (const type of ["keyDown", "keyUp"])
			await browser.call("Input.dispatchKeyEvent", { type, key: name, ...(type === "keyDown" ? text : {}) });
	};
	const mouse = (type: string, x: number, y: number, buttons: number) =>
		browser.call("Input.dispatchMouseEvent", {
			type,
			x,
			y,
			button: buttons ? "left" : "none",
			buttons,
			clickCount: 1,
		});

	const choice = `document.querySelector('[data-preference-choice="wizards.themes.background"] input[value="sky"]')`;
	await world.page.open(`${world.path()}?modal=pi.chrome.me/wizards-backgrounds`);
	await once("the choice", `(${choice}?.checked || ${choice}?.click(), ${choice}?.checked === true)`);
	await once("the background", `document.querySelector('[data-wizards-scene="sky"]') !== null`);
	await world.page.open(world.path());
	await once("the page", `document.querySelector("aside[data-coding-sidebar] a[data-coding-thing]") !== null`);
	await once("the background over it", `document.querySelector("[data-wizards-scene]") !== null`);
	await js("document.activeElement.blur()");
	await key("p");
	await key("i");
	await once("the game", `${LAYER}?.dataset.wizardsPlay === "sky"`);
	const middle = await js<{ x: number; y: number }>("({ x: innerWidth / 2, y: innerHeight / 2 })");
	// The whale swims in.
	await rest(3500);

	const pull = async (to: { x: number; y: number }) => {
		await mouse("mouseMoved", middle.x, middle.y, 0);
		await mouse("mousePressed", middle.x, middle.y, 1);
		const [x, y] = [middle.x - (to.x - middle.x) / TIMES, middle.y - (to.y - middle.y) / TIMES];
		await mouse("mouseMoved", (x + middle.x) / 2, (y + middle.y) / 2, 1);
		await mouse("mouseMoved", x, y, 1);
		await rest(120);
		return { x, y };
	};
	const shoot = async (to: { x: number; y: number }) => {
		const { x, y } = await pull(to);
		await browser.call("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
		// The leap, and the way back to the middle.
		await rest(3000);
	};
	const middleOf = (target: string) =>
		js<{ x: number; y: number }>(`(() => {
			const { x, y, width, height } = ${target}.getBoundingClientRect();
			return { x: x + width / 2, y: y + height / 2 };
		})()`);

	// Things that do something, or leave the page, side by side. They only count what reaches them.
	const things = [
		["a button", '<button type="button">Open</button>', 0],
		["a link to elsewhere", '<a href="https://example.com/">Open</a>', 0],
		["a link in a new tab", '<a href="/w/x" target="_blank">Open</a>', 0],
		["a download", '<a href="/w/x" download>Open</a>', 0],
		["an address that may do something", '<a href="/api/sign-out">Open</a>', 0],
		["a link that is a button", '<a href="/w/x" role="button">Open</a>', 0],
		["a button in a link", '<a href="/w/x"><button type="button">Open</button></a>', 0],
		[
			"a tab with a menu",
			'<div role="tablist"><button role="tab" type="button" aria-haspopup="menu">Open</button></div>',
			0,
		],
		["a tab that is off", '<div role="tablist"><div role="tab" aria-disabled="true">Open</div></div>', 0],
		["a tab of a form", '<form><div role="tablist"><button role="tab">Open</button></div></form>', 0],
		["a tab", '<div role="tablist"><button role="tab" type="button">Open</button></div>', 1],
	] as const;
	for (const [what, html, presses] of things) {
		await js(`(() => {
			window.pressed = 0;
			const place = document.createElement("div");
			place.id = "target";
			place.style.cssText = "position:fixed;z-index:9999;left:${middle.x + 200}px;top:${middle.y - 160}px";
			place.innerHTML = ${JSON.stringify(html)};
			for (const one of place.querySelectorAll("a, button, [role=tab]"))
				one.style.cssText = "display:inline-block;padding:18px 40px;background:white";
			place.addEventListener("click", (event) => { pressed++; event.preventDefault(); });
			document.body.append(place);
		})()`);
		await shoot(await middleOf(`document.getElementById("target")`));
		assert.equal(await js("pressed"), presses, what);
		assert.equal(await js(`${LAYER} !== null`), true, `${what}: the game goes on`);
		await js(`document.getElementById("target").remove()`);
	}

	const before = await js<string>("location.pathname");
	const link = `[...document.querySelectorAll("aside[data-coding-sidebar] a[data-coding-thing]:not([aria-current])")]
		.find((one) => one.checkVisibility())`;
	await shoot(await middleOf(link));
	assert.notEqual(await js("location.pathname"), before, "a link in the sidebar opens");
	assert.equal(await js(`${LAYER} !== null`), true, "and the game goes on over the next page");

	// Escape first gives up the pull.
	const now = await js<string>("location.pathname");
	const { x, y } = await pull(await middleOf(link));
	await key("Escape");
	await rest(300);
	assert.equal(await js(`${LAYER} !== null`), true, "the game is still there");
	await browser.call("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
	await rest(1500);
	assert.equal(await js("location.pathname"), now, "and nothing was shot");
	// Any other change of the page ends it.
	await rest(2000);
	await js(`history.pushState(null, "", location.href + "#elsewhere")`);
	await once("the end by another page", `${LAYER} === null`);
	await js("document.activeElement.blur()");
	await key("p");
	await key("i");
	await once("the game again", `${LAYER} !== null`);
	await key("Escape");
	await once("the end by Escape", `${LAYER} === null`);
});
