// The plugin as people install it, with all parts and without a package.json, so without npm. And each part alone.

import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { it } from "node:test";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { testServer } from "@earendil-works/pi-roam/v1/testing";
import { alone, joined, PLUGINS } from "./world.ts";

for (const plugin of ["the release", ...PLUGINS] as const)
	it(`loads ${plugin} alone, without npm`, async () => {
		const folder = plugin === "the release" ? joined("alone") : alone(plugin, "alone");
		assert.equal(existsSync(`${folder}/package.json`), false);
		const files = readdirSync(folder, { recursive: true, encoding: "utf8" });
		const licenses = files.filter((file) => file.includes("LICENSE")).length;
		assert.equal(
			licenses,
			plugin === "themes" || plugin === "the release" ? 9 : 1,
			"its own, and one for each font and the icons",
		);
		const server = await testServer({ plugins: [folder] }, context);
		await server.close(context);
	});
