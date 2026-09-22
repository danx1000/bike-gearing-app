export interface PowerInputs {
  speedMps: number;
  gradePct: number;
  riderKg: number;
  bikeKg: number;
  cdaM2: number;
  crr: number;
  airDensityKgM3: number;
  drivetrainEfficiency: number;
}

export interface PowerResults {
  totalMassKg: number;
  roadAngleRad: number;
  aerodynamicPowerW: number;
  rollingPowerW: number;
  gravityPowerW: number;
  wheelPowerW: number;
  pedalPowerW: number;
}

export const GRAVITY_MPS2 = 9.80665;

export function calculatePower(inputs: PowerInputs): PowerResults {
  const {
    speedMps,
    gradePct,
    riderKg,
    bikeKg,
    cdaM2,
    crr,
    airDensityKgM3,
    drivetrainEfficiency,
  } = inputs;

  const totalMassKg = riderKg + bikeKg;
  const roadAngleRad = Math.atan(gradePct / 100);

  const aerodynamicPowerW =
    0.5 *
    airDensityKgM3 *
    cdaM2 *
    speedMps ** 3;

  const rollingPowerW =
    crr *
    totalMassKg *
    GRAVITY_MPS2 *
    Math.cos(roadAngleRad) *
    speedMps;

  const gravityPowerW =
    totalMassKg *
    GRAVITY_MPS2 *
    Math.sin(roadAngleRad) *
    speedMps;

  const wheelPowerW =
    aerodynamicPowerW +
    rollingPowerW +
    gravityPowerW;

  const pedalPowerW =
    wheelPowerW > 0
      ? wheelPowerW / drivetrainEfficiency
      : 0;

  return {
    totalMassKg,
    roadAngleRad,
    aerodynamicPowerW,
    rollingPowerW,
    gravityPowerW,
    wheelPowerW,
    pedalPowerW,
  };
}