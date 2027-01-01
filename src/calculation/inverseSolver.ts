import { gearRatio } from './gearing';
import { calculatePower } from './power';
import type { TireSpec } from './types';
import { circumferenceM } from './wheel';

export interface InversePhysics {
  cdaM2: number;
  crr: number;
  airDensityKgM3: number;
  drivetrainEfficiency: number;
}

export interface InverseQuery {
  gradePct: number;
  totalKg: number;
  targetClimbingPowerW: number;
  targetCadenceRpm: number;
  referenceTire?: TireSpec;
}

export interface CandidateSetup {
  presetId: string;
  frontTeeth: number[];
  rearTeeth: number[];
  tire: TireSpec;
}

export interface InverseMatch {
  presetId: string;
  satisfied: boolean;
  lowestRatio: number;
  lowestDevelopmentM: number;
  cadenceAtTargetPowerRpm: number;
}

export interface InverseResult {
  climbingSpeedMps: number;
  requiredDevelopmentM: number;
  equivalentRequiredRatio?: number;
  matches: InverseMatch[];
}

export const DEFAULT_INVERSE_PHYSICS: InversePhysics = {
  cdaM2: 0.4,
  crr: 0.005,
  airDensityKgM3: 1.225,
  drivetrainEfficiency: 0.97,
};

const SPEED_TOLERANCE_MPS = 0.001;
const MAX_ITERATIONS = 100;
const INITIAL_UPPER_SPEED_MPS = 5;
const MAX_UPPER_SPEED_MPS = 30;

function validateQuery(query: InverseQuery, physics: InversePhysics): void {
  if (query.gradePct < 0 || query.gradePct > 20) {
    throw new RangeError('Inverse solver grade must be between 0% and 20%.');
  }
  if (query.totalKg <= 0) {
    throw new RangeError('Total mass must be greater than zero.');
  }
  if (query.targetClimbingPowerW <= 0) {
    throw new RangeError('Target climbing power must be greater than zero.');
  }
  if (query.targetCadenceRpm <= 0) {
    throw new RangeError('Target cadence must be greater than zero.');
  }
  if (physics.drivetrainEfficiency <= 0 || physics.drivetrainEfficiency > 1) {
    throw new RangeError('Drivetrain efficiency must be greater than 0 and at most 1.');
  }
}

function wheelPowerAtSpeed(
  speedMps: number,
  query: InverseQuery,
  physics: InversePhysics,
): number {
  return calculatePower({
    speedMps,
    gradePct: query.gradePct,
    riderKg: query.totalKg,
    bikeKg: 0,
    cdaM2: physics.cdaM2,
    crr: physics.crr,
    airDensityKgM3: physics.airDensityKgM3,
    drivetrainEfficiency: physics.drivetrainEfficiency,
  }).wheelPowerW;
}

export function solveClimbingSpeedMps(
  query: InverseQuery,
  physics: InversePhysics = DEFAULT_INVERSE_PHYSICS,
): number {
  validateQuery(query, physics);

  const targetWheelPowerW =
    query.targetClimbingPowerW * physics.drivetrainEfficiency;

  let lower = 0;
  let upper = INITIAL_UPPER_SPEED_MPS;

  while (
    wheelPowerAtSpeed(upper, query, physics) < targetWheelPowerW &&
    upper < MAX_UPPER_SPEED_MPS
  ) {
    upper = Math.min(upper * 2, MAX_UPPER_SPEED_MPS);
  }

  if (wheelPowerAtSpeed(upper, query, physics) < targetWheelPowerW) {
    throw new Error('Unable to bracket inverse-solver climbing speed.');
  }

  for (let iteration = 0; iteration < MAX_ITERATIONS; iteration += 1) {
    const mid = (lower + upper) / 2;
    const midPowerW = wheelPowerAtSpeed(mid, query, physics);

    if (Math.abs(upper - lower) <= SPEED_TOLERANCE_MPS) {
      return mid;
    }

    if (midPowerW < targetWheelPowerW) {
      lower = mid;
    } else {
      upper = mid;
    }
  }

  throw new Error('Inverse solver failed to converge.');
}

export function lowestRatio(frontTeeth: number[], rearTeeth: number[]): number {
  if (frontTeeth.length === 0 || rearTeeth.length === 0) {
    throw new Error('Candidate setup must contain at least one front and rear sprocket.');
  }

  const smallestFront = Math.min(...frontTeeth);
  const largestRear = Math.max(...rearTeeth);
  return gearRatio(smallestFront, largestRear);
}

export function matchSetupToDevelopment(
  setup: CandidateSetup,
  requiredDevelopmentM: number,
  climbingSpeedMps: number,
): InverseMatch {
  const ratio = lowestRatio(setup.frontTeeth, setup.rearTeeth);
  const lowestDevelopmentM = circumferenceM(setup.tire) * ratio;
  const cadenceAtTargetPowerRpm =
    (climbingSpeedMps * 60) / lowestDevelopmentM;

  return {
    presetId: setup.presetId,
    satisfied: lowestDevelopmentM <= requiredDevelopmentM,
    lowestRatio: ratio,
    lowestDevelopmentM,
    cadenceAtTargetPowerRpm,
  };
}

export function solveInverse(
  query: InverseQuery,
  setups: CandidateSetup[],
  physics: InversePhysics = DEFAULT_INVERSE_PHYSICS,
): InverseResult {
  const climbingSpeedMps = solveClimbingSpeedMps(query, physics);
  const requiredDevelopmentM =
    (climbingSpeedMps * 60) / query.targetCadenceRpm;

  const equivalentRequiredRatio = query.referenceTire
    ? requiredDevelopmentM / circumferenceM(query.referenceTire)
    : undefined;

  return {
    climbingSpeedMps,
    requiredDevelopmentM,
    equivalentRequiredRatio,
    matches: setups.map((setup) =>
      matchSetupToDevelopment(setup, requiredDevelopmentM, climbingSpeedMps),
    ),
  };
}
