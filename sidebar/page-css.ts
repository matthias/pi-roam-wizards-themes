import { pageSheet } from "../kit/page-sheet.ts";
import { sidebarPlugin } from "./plugin.ts";
import { SIDEBAR_CSS } from "./sidebar-css.ts";

export const { script, dressPage } = pageSheet(sidebarPlugin.id("page"), SIDEBAR_CSS);
