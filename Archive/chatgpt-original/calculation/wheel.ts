import type { TireSpec } from './types';

export function estimatedDiameterM(tire: TireSpec): number {
  return (tire.beadSeatDiameterMm + 2 * tire.widthMm) / 1000;
}

export function circumferenceM(tire: TireSpec): number {
  if (tire.measuredCircumferenceM !== undefined) {
    return tire.measuredCircumferenceM;
  }

  return Math.PI * estimatedDiameterM(tire);
}

export function effectiveDiameterM(tire: TireSpec): number {
  return circumferenceM(tire) / Math.PI;
}