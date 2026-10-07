export function gearRatio(
  frontTeeth: number,
  rearTeeth: number
): number {
  return frontTeeth / rearTeeth;
}

export function developmentM(
  circumferenceM: number,
  ratio: number
): number {
  return circumferenceM * ratio;
}

export function speedMps(
  developmentM: number,
  cadenceRpm: number
): number {
  return (developmentM * cadenceRpm) / 60;
}

export function wheelRpm(
  cadenceRpm: number,
  ratio: number
): number {
  return cadenceRpm * ratio;
}

export function torqueMultiplier(
  frontTeeth: number,
  rearTeeth: number
): number {
  return rearTeeth / frontTeeth;
}

export function chainSpeedMps(
  cadenceRpm: number,
  frontTeeth: number
): number {
  const chainPitchM = 0.0127;

  return (cadenceRpm / 60) * frontTeeth * chainPitchM;
}

export function gearRangePct(
  frontTeeth: number[],
  rearTeeth: number[]
): number {
  const ratios: number[] = [];

  for (const front of frontTeeth) {
    for (const rear of rearTeeth) {
      ratios.push(gearRatio(front, rear));
    }
  }

  const minRatio = Math.min(...ratios);
  const maxRatio = Math.max(...ratios);

  return (maxRatio / minRatio) * 100;
}