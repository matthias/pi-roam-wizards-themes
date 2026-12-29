// Where the sun and the moon stand over a place, to about a degree. The formulas are the short ones of the astronomical
// almanac.

const RADIANS = Math.PI / 180;
const sin = (degrees: number) => Math.sin(degrees * RADIANS);
const cos = (degrees: number) => Math.cos(degrees * RADIANS);
const DAY = 86_400_000;
/** Noon of the first of January 2000, which the formulas count from. */
const START = Date.UTC(2000, 0, 1, 12);
const TILT = 23.439;

export type Standing = {
	/** Degrees over the horizon; below it less than 0. */
	readonly height: number;
	/** Degrees from north by east. */
	readonly way: number;
};

function standing(days: number, long: number, wide: number, latitude: number, longitude: number): Standing {
	const rise = Math.atan2(sin(long) * cos(TILT) - Math.tan(wide * RADIANS) * sin(TILT), cos(long)) / RADIANS;
	const north = Math.asin(sin(wide) * cos(TILT) + cos(wide) * sin(TILT) * sin(long)) / RADIANS;
	const hour = 280.461 + 360.98564737 * days + longitude - rise;
	return {
		height: Math.asin(sin(latitude) * sin(north) + cos(latitude) * cos(north) * cos(hour)) / RADIANS,
		way:
			(Math.atan2(-sin(hour), Math.tan(north * RADIANS) * cos(latitude) - sin(latitude) * cos(hour)) / RADIANS +
				360) %
			360,
	};
}

function sunLong(days: number): number {
	const turned = 357.529 + 0.98560028 * days;
	return 280.459 + 0.98564736 * days + 1.915 * sin(turned) + 0.02 * sin(2 * turned);
}

export function sunAt(now: number, latitude: number, longitude: number): Standing {
	const days = (now - START) / DAY;
	return standing(days, sunLong(days), 0, latitude, longitude);
}

/** `age`: 0 new, 0.5 full, towards 1 new again. */
export function moonAt(now: number, latitude: number, longitude: number): Standing & { readonly age: number } {
	const days = (now - START) / DAY;
	const middle = 218.316 + 13.176396 * days;
	const near = 134.963 + 13.064993 * days;
	const cross = 93.272 + 13.22935 * days;
	const apart = middle - sunLong(days);
	const long = middle + 6.289 * sin(near) + 1.274 * sin(2 * apart - near) + 0.658 * sin(2 * apart);
	const wide = 5.128 * sin(cross);
	const at = standing(days, long, wide, latitude, longitude);
	return {
		...at,
		// It is so near that it stands a little lower than from the middle of the earth.
		height: at.height - 0.95 * cos(at.height),
		age: ((((long - sunLong(days)) % 360) + 360) % 360) / 360,
	};
}
