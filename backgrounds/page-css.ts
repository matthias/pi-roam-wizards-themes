// The page over a background, on every page from its first frame: what was written for this person last time.

import { pageSheet } from "../kit/page-sheet.ts";
import { backgroundsPlugin } from "./plugin.ts";

export const REMEMBERED = backgroundsPlugin.id("page");
export const { script, dressPage } = pageSheet(REMEMBERED, "");
