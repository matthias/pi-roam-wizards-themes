// The icons Pi Roam has none of, drawn as its own are: 16 pixels, one weight.

import type { ReactNode } from "react";

const Icon = ({ children }: { readonly children: ReactNode }) => (
	<svg
		aria-hidden="true"
		fill="none"
		height="1em"
		stroke="currentColor"
		strokeLinecap="round"
		strokeWidth="1.5"
		viewBox="0 0 16 16"
		width="1em"
		xmlns="http://www.w3.org/2000/svg"
	>
		{children}
	</svg>
);

export const ArrangeIcon = () => (
	<Icon>
		<path d="M2.5 4.5h11M4.75 8h6.5M6.75 11.5h2.5" />
	</Icon>
);

export const FolderIcon = () => (
	<Icon>
		<path d="M2 4.25c0-.7.55-1.25 1.25-1.25h2.9l1.6 1.75h5c.7 0 1.25.55 1.25 1.25v5.75c0 .7-.55 1.25-1.25 1.25h-9.5C2.55 13 2 12.45 2 11.75z" />
	</Icon>
);
