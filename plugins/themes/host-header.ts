// Pi Roam's Mac app and Radius draw a bar of their own around the page, light or dark as the person's scheme says. A theme
// on a dark ground is dark in either scheme, so the bar is told to be dark as long as such a theme is shown. Said over Pi
// Roam's own channel to its host, in the words of its host bridge (version 1).

import { LinkBase, useRegistry } from "@earendil-works/pi-roam/v1/web";
import { HostNeedsSeparateBar, Theme as Scheme } from "@earendil-works/pi-roam/v1/web/chrome";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { useEffect, useRef } from "react";
import { HELD_NIGHT } from "./kit/look.ts";
import { isNight } from "./kit/scheme.ts";

type Channel = { postMessage(message: unknown): void };
type Host = {
	readonly send: (preference: "system" | "light" | "dark") => void;
	/** Calls back whenever the host answers the page: it then has the person's own scheme. */
	readonly onHello: (heard: () => void) => () => void;
};

const CHANNEL = "pi-host";
/** Until the host shows the scheme Pi Roam gave it, and the page knows from it whether it is night. */
const SETTLED = 250;

const isHello = (message: unknown) => (message as { kind?: unknown } | null | undefined)?.kind === "hello";
const words = (preference: string) => ({ kind: "appearance", version: 1, preference });

function appHost(): Host | undefined {
	const page = window as unknown as {
		webkit?: { messageHandlers?: { piHost?: Channel } };
		chrome?: { webview?: Channel };
	};
	const channel = page.webkit?.messageHandlers?.piHost ?? page.chrome?.webview;
	if (typeof channel?.postMessage !== "function") return undefined;
	return {
		send: (preference) => channel.postMessage(words(preference)),
		onHello: (heard) => {
			const listen = (event: Event) => {
				if (isHello((event as CustomEvent<unknown>).detail)) heard();
			};
			window.addEventListener(CHANNEL, listen);
			return () => window.removeEventListener(CHANNEL, listen);
		},
	};
}

/** The page that shows Pi Roam in a frame. Pi Roam takes a link base only from that page's own origin. */
function framingHost(base: string): Host | undefined {
	const { parent } = window;
	if (parent === window) return undefined;
	const { origin } = new URL(base);
	return {
		send: (preference) => parent.postMessage({ channel: CHANNEL, message: words(preference) }, origin),
		onHello: (heard) => {
			const listen = ({ source, origin: from, data }: MessageEvent) => {
				if (source === parent && from === origin && data?.channel === CHANNEL && isHello(data.message)) heard();
			};
			window.addEventListener("message", listen);
			return () => window.removeEventListener("message", listen);
		},
	};
}

/** Pi Roam writes this once the host has answered. Before that it takes no word from the page. */
const hasAnswered = () => document.documentElement.style.getPropertyValue("--titlebar-area-height") !== "";

/** Keeps the bar around the page dark while `isAlwaysDark`, and gives it back to the person's scheme after. */
export function useHostHeader(isAlwaysDark: boolean): void {
	const isApp = useRegistry(HostNeedsSeparateBar) === true;
	const base = useRegistry(LinkBase);
	const [scheme] = usePreference(Scheme);
	const latest = useRef(scheme);
	latest.current = scheme;
	const giveBack = useRef<() => void>(undefined);

	// biome-ignore lint/correctness/useExhaustiveDependencies: Pi Roam tells the host each new scheme, so it is told again after.
	useEffect(() => {
		const host = isApp ? appHost() : base ? framingHost(base) : undefined;
		if (host === undefined) return;
		const root = document.documentElement;
		giveBack.current?.();
		giveBack.current = undefined;
		if (!isAlwaysDark) return;
		let timer: ReturnType<typeof setTimeout> | undefined;
		const darken = () => {
			clearTimeout(timer);
			root.removeAttribute(HELD_NIGHT);
			timer = setTimeout(() => {
				if (!hasAnswered()) return;
				// A dark bar may tell the page that it is night: what it was before still counts for the tone of the theme.
				root.setAttribute(HELD_NIGHT, isNight() ? "yes" : "no");
				host.send("dark");
			}, SETTLED);
		};
		const stop = host.onHello(darken);
		darken();
		return () => {
			clearTimeout(timer);
			stop();
			if (!root.hasAttribute(HELD_NIGHT)) return;
			giveBack.current = () => {
				root.removeAttribute(HELD_NIGHT);
				host.send(latest.current);
			};
		};
	}, [isApp, base, isAlwaysDark, scheme]);

	useEffect(() => () => giveBack.current?.(), []);
}
