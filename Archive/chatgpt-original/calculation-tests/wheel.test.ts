import { describe, expect, it } from 'vitest';
import {
  circumferenceM,
  effectiveDiameterM,
  estimatedDiameterM,
} from '../calculation/wheel';

describe('wheel calculations', () => {
  it('calculates a 28-622 tire diameter and circumference', () => {
    const tire = {
      widthMm: 28,
      beadSeatDiameterMm: 622,
    };

    expect(estimatedDiameterM(tire)).toBeCloseTo(0.678, 6);
    expect(circumferenceM(tire)).toBeCloseTo(2.13, 3);
  });

  it('uses measured circumference when supplied', () => {
    const tire = {
      widthMm: 28,
      beadSeatDiameterMm: 622,
      measuredCircumferenceM: 2.105,
    };

    expect(circumferenceM(tire)).toBeCloseTo(2.105, 6); 
    expect(effectiveDiameterM(tire)).toBeCloseTo(
      2.105 / Math.PI,
      6
    );
  });
});
