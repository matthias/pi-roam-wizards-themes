// A plugin's folder as people get it, with a copy of what the plugins share: node scripts/alone.ts <plugin> <folder>

import { cpSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const [plugin, to] = process.argv.slice(2);
const from = fileURLToPath(new URL(`../plugins/${plugin}`, import.meta.url));
if (!plugin || !to || !existsSync(`${from}/plugin.json`)) throw new Error("node scripts/alone.ts <plugin> <folder>");
if (existsSync(to)) throw new Error(`${to} is there already`);
cpSync(from, to, { recursive: true, dereference: true });
