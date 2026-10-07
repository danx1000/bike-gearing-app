import { describe, expect, it } from 'vitest';
import {
  developmentM,
  gearRangePct,
  gearRatio,
  speedMps,
} from '../calculation/gearing';
import { circumferenceM } from '../calculation/wheel';
import { metersToFeet, mpsToMph } from '../calculation/units';

describe('gearing calculations', () => {
  it('reproduces V1: 34x34, 28-622 tire, 80 RPM', () => {
    const tireCircumference = circumferenceM({
      widthMm: 28,
      beadSeatDiameterMm: 622,
    });

    const ratio = gearRatio(34, 34);
    const development = developmentM(tireCircumference, ratio);
    const speed = speedMps(development, 80);

    expect(ratio).toBeCloseTo(1.0, 6);
    expect(metersToFeet(development)).toBeCloseTo(7.0, 1);
    expect(mpsToMph(speed)).toBeCloseTo(6.4, 1);
  });

  it('calculates Road 50/34 with 11-34 gear range', () => {
    const range = gearRangePct(
      [34, 50],
      [11, 12, 13, 14, 15, 17, 19, 21, 24, 28, 32, 34]
    );

    expect(range).toBeCloseTo(454.545, 3);
    expect(Math.round(range)).toBe(455);
  });

  it('calculates Gravel 1x 40T with 10-44 gear range', () => {
    const range = gearRangePct(
      [40],
      [10, 12, 14, 16, 18, 21, 24, 28, 32, 38, 44]
    );

    expect(range).toBeCloseTo(440, 6);
  });
});
