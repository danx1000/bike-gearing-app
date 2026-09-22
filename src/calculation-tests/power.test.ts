import { describe, expect, it } from 'vitest';
import { calculatePower } from '../calculation/power';
import { circumferenceM } from '../calculation/wheel';
import {
  developmentM,
  gearRatio,
  speedMps,
} from '../calculation/gearing';

const LB_TO_KG = 0.45359237;

function speedForGear(
  frontTeeth: number,
  rearTeeth: number,
  widthMm: number,
  beadSeatDiameterMm: number,
  cadenceRpm: number
): number {
  const circumference = circumferenceM({
    widthMm,
    beadSeatDiameterMm,
  });

  const ratio = gearRatio(frontTeeth, rearTeeth);
  const development = developmentM(circumference, ratio);

  return speedMps(development, cadenceRpm);
}

function defaultPowerInputs(
  speed: number,
  gradePct: number,
  riderLb = 175,
  bikeLb = 22
) {
  return {
    speedMps: speed,
    gradePct,
    riderKg: riderLb * LB_TO_KG,
    bikeKg: bikeLb * LB_TO_KG,
    cdaM2: 0.4,
    crr: 0.005,
    airDensityKgM3: 1.225,
    drivetrainEfficiency: 0.97,
  };
}

describe('power calculations', () => {
  it('reproduces V2 climb: 34x28 at 80 RPM and 6% grade', () => {
    const speed = speedForGear(34, 28, 28, 622, 80);

    const result = calculatePower(
      defaultPowerInputs(speed, 6)
    );

    expect(result.pedalPowerW).toBeCloseTo(212, 0);
  });

  it('reproduces V3 easier climb: 34x34 at 80 RPM and 6% grade', () => {
    const speed = speedForGear(34, 34, 28, 622, 80);

    const result = calculatePower(
      defaultPowerInputs(speed, 6)
    );

    expect(result.pedalPowerW).toBeCloseTo(172, 0);
  });

  it('reproduces V4 high road gear: 50x11 at 90 RPM on flat ground', () => {
    const speed = speedForGear(50, 11, 28, 622, 90);

    const result = calculatePower(
      defaultPowerInputs(speed, 0)
    );

    expect(result.pedalPowerW).toBeCloseTo(839, 0);
  });

  it('reproduces V5 descent and floors pedal power at 0 W', () => {
    const speed = speedForGear(50, 11, 28, 622, 90);

    const result = calculatePower(
      defaultPowerInputs(speed, -10)
    );

    expect(result.wheelPowerW).toBeLessThan(0);
    expect(result.pedalPowerW).toBe(0);
  });

  it('reproduces V6 gravel climb', () => {
    const speed = speedForGear(40, 44, 40, 622, 75);

    const result = calculatePower(
      defaultPowerInputs(speed, 8)
    );

    expect(result.pedalPowerW).toBeCloseTo(196, 0);
  });

  it('reproduces V7 mountain climb', () => {
    const speed = speedForGear(32, 51, 61, 622, 70);

    const result = calculatePower(
      defaultPowerInputs(speed, 10, 175, 30)
    );

    expect(result.pedalPowerW).toBeCloseTo(169, 0);
  });
});