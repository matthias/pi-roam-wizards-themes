// The plugin as people install it: its folder alone, without a package.json, so without npm.

import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { it } from "node:test";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { testServer } from "@earendil-works/pi-roam/v1/testing";
import { alone } from "./world.ts";

it("loads alone, without npm", async () => {
	const folder = alone("alone");
	assert.equal(existsSync(`${folder}/package.json`), false);
	const files = readdirSync(folder, { recursive: true, encoding: "utf8" });
	assert.equal(
		files.filter((file) => file.includes("LICENSE")).length,
		9,
		"a license for each font, and for the icons",
	);
	const server = await testServer({ plugins: [folder] }, context);
	await server.close(context);
});
