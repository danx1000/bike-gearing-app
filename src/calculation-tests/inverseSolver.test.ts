import { describe, expect, it } from 'vitest';
import {
  solveInverse,
  type CandidateSetup,
} from '../calculation/inverseSolver';
import { mpsToMph } from '../calculation/units';

const LB_TO_KG = 0.45359237;

const setups: CandidateSetup[] = [
  {
    presetId: 'road-2x',
    frontTeeth: [34, 50],
    rearTeeth: [11, 12, 13, 14, 15, 17, 19, 21, 24, 28, 32, 34],
    tire: { widthMm: 28, beadSeatDiameterMm: 622 },
  },
  {
    presetId: 'gravel-2x',
    frontTeeth: [30, 46],
    rearTeeth: [11, 13, 15, 17, 19, 21, 24, 28, 32, 36],
    tire: { widthMm: 40, beadSeatDiameterMm: 622 },
  },
  {
    presetId: 'gravel-1x',
    frontTeeth: [40],
    rearTeeth: [10, 12, 14, 16, 18, 21, 24, 28, 32, 38, 44],
    tire: { widthMm: 40, beadSeatDiameterMm: 622 },
  },
  {
    presetId: 'mountain-1x',
    frontTeeth: [32],
    rearTeeth: [10, 12, 14, 16, 18, 21, 24, 28, 33, 39, 45, 51],
    tire: { widthMm: 61, beadSeatDiameterMm: 622 },
  },
];

function queryForGrade(gradePct: number) {
  return {
    gradePct,
    totalKg: (190 + 22) * LB_TO_KG,
    targetClimbingPowerW: 180,
    targetCadenceRpm: 75,
    referenceTire: { widthMm: 40, beadSeatDiameterMm: 622 },
  };
}

describe('inverse solver', () => {
  it('reproduces I1 at 8% grade', () => {
    const result = solveInverse(queryForGrade(8), setups);

    expect(mpsToMph(result.climbingSpeedMps)).toBeCloseTo(4.8, 1);
    expect(result.requiredDevelopmentM).toBeCloseTo(1.72, 2);

    const mountain = result.matches.find((match) => match.presetId === 'mountain-1x');
    expect(mountain?.satisfied).toBe(true);
    expect(mountain?.lowestDevelopmentM).toBeCloseTo(1.47, 2);

    expect(result.matches.filter((match) => match.satisfied)).toHaveLength(1);
  });

  it('reproduces I2 at 10% grade and correctly rejects Mountain at exactly 75 RPM', () => {
    const result = solveInverse(queryForGrade(10), setups);

    expect(mpsToMph(result.climbingSpeedMps)).toBeCloseTo(3.9, 1);
    expect(result.requiredDevelopmentM).toBeCloseTo(1.41, 2);
    expect(result.equivalentRequiredRatio).toBeCloseTo(0.64, 2);

    const road = result.matches.find((match) => match.presetId === 'road-2x');
    const mountain = result.matches.find((match) => match.presetId === 'mountain-1x');

    expect(road?.satisfied).toBe(false);
    expect(mountain?.satisfied).toBe(false);
    expect(mountain?.cadenceAtTargetPowerRpm).toBeCloseTo(72, 0);
  });

  it('reproduces I3 at 12% grade', () => {
    const result = solveInverse(queryForGrade(12), setups);

    expect(mpsToMph(result.climbingSpeedMps)).toBeCloseTo(3.3, 1);
    expect(result.requiredDevelopmentM).toBeCloseTo(1.19, 2);
    expect(result.matches.every((match) => !match.satisfied)).toBe(true);
  });

  it('uses wheel-aware development rather than raw ratio for matching (AT-018)', () => {
    const result = solveInverse(queryForGrade(10), setups);
    const mountain = result.matches.find((match) => match.presetId === 'mountain-1x');

    expect(mountain).toBeDefined();
    expect(mountain!.lowestRatio).toBeLessThan(result.equivalentRequiredRatio!);
    expect(mountain!.lowestDevelopmentM).toBeGreaterThan(result.requiredDevelopmentM);
    expect(mountain!.satisfied).toBe(false);
  });

  it('rejects negative grades in the inverse recommendation', () => {
    expect(() => solveInverse(queryForGrade(-1), setups)).toThrow(RangeError);
  });
});
