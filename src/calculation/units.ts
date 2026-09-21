export const METERS_PER_MILE = 1609.344;
export const SECONDS_PER_HOUR = 3600;
export const FEET_PER_METER = 3.280839895;

export function mpsToMph(mps: number): number {
  return (mps * SECONDS_PER_HOUR) / METERS_PER_MILE;
}

export function metersToFeet(meters: number): number {
  return meters * FEET_PER_METER;
}