// The seven icons Pi has none of, from Lucide (icons-LICENSE.txt).

import type { SVGProps } from "react";

type IconProps = Omit<SVGProps<SVGSVGElement>, "width" | "height"> & { readonly size?: number };

function Icon({ size = 24, ...rest }: IconProps) {
	return (
		<svg
			aria-hidden="true"
			fill="none"
			height={size}
			stroke="currentColor"
			strokeLinecap="round"
			strokeLinejoin="round"
			strokeWidth={2}
			viewBox="0 0 24 24"
			width={size}
			xmlns="http://www.w3.org/2000/svg"
			{...rest}
		/>
	);
}

export function ALargeSmall(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="m15 16 2.536-7.328a1.02 1.02 1 0 1 1.928 0L22 16" />
			<path d="M15.697 14h5.606" />
			<path d="m2 16 4.039-9.69a.5.5 0 0 1 .923 0L11 16" />
			<path d="M3.304 13h6.392" />
		</Icon>
	);
}

export function Contrast(props: IconProps) {
	return (
		<Icon {...props}>
			<circle cx="12" cy="12" r="10" />
			<path d="M12 18a6 6 0 0 0 0-12z" />
		</Icon>
	);
}

export function Minus(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M5 12h14" />
		</Icon>
	);
}

export function Monitor(props: IconProps) {
	return (
		<Icon {...props}>
			<rect width="20" height="14" x="2" y="3" rx="2" />
			<line x1="8" x2="16" y1="21" y2="21" />
			<line x1="12" x2="12" y1="17" y2="21" />
		</Icon>
	);
}

export function Moon(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />
		</Icon>
	);
}

export function Plus(props: IconProps) {
	return (
		<Icon {...props}>
			<path d="M5 12h14" />
			<path d="M12 5v14" />
		</Icon>
	);
}

export function Sun(props: IconProps) {
	return (
		<Icon {...props}>
			<circle cx="12" cy="12" r="4" />
			<path d="M12 2v2" />
			<path d="M12 20v2" />
			<path d="m4.93 4.93 1.41 1.41" />
			<path d="m17.66 17.66 1.41 1.41" />
			<path d="M2 12h2" />
			<path d="M20 12h2" />
			<path d="m6.34 17.66-1.41 1.41" />
			<path d="m19.07 4.93-1.41 1.41" />
		</Icon>
	);
}
