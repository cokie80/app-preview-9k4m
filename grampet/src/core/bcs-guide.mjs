import { roundTo } from './pet-nutrition.mjs';

export const BCS_QUESTION_WEIGHTS = Object.freeze({
  thin: -1,
  ideal: 0,
  over: 1,
  obese: 1.5
});

export const GROWTH_LIFE_STAGES = Object.freeze([
  'puppy_young',
  'puppy_older',
  'kitten_young',
  'kitten_mid',
  'kitten_older'
]);

export function isGrowthLifeStage(lifeStage) {
  return GROWTH_LIFE_STAGES.includes(String(lifeStage || ''));
}

export function clampBcs(score) {
  const n = Number(score);
  if (!Number.isFinite(n)) return 5;
  return Math.min(9, Math.max(1, Math.round(n)));
}

export function canApplyWeightLossFromBcs(bcsScore, lifeStage) {
  const n = Number(bcsScore);
  if (!Number.isFinite(n)) return false;
  const bcs = clampBcs(n);
  return bcs >= 6 && !isGrowthLifeStage(lifeStage);
}

export function scoreBcsFromAnswers({ ribs = 'ideal', waist = 'ideal', tuck = 'ideal' } = {}) {
  const w1 = BCS_QUESTION_WEIGHTS[ribs] ?? 0;
  const w2 = BCS_QUESTION_WEIGHTS[waist] ?? 0;
  const w3 = BCS_QUESTION_WEIGHTS[tuck] ?? 0;
  return clampBcs(5 + Math.round(w1 + w2 + w3));
}

export function getBcsCategory(score) {
  const bcs = clampBcs(score);
  if (bcs <= 3) return 'underweight';
  if (bcs <= 5) return 'ideal';
  if (bcs <= 7) return 'overweight';
  return 'obese';
}

export function calculateIdealWeightFromBcs(currentWeightKg, bcsScore) {
  const weight = Number(currentWeightKg);
  if (!Number.isFinite(weight) || weight <= 0) {
    throw new RangeError('currentWeightKg must be a positive number');
  }
  const bcs = clampBcs(bcsScore);
  if (bcs === 4 || bcs === 5) return roundTo(weight, 1);
  if (bcs >= 6) {
    const excessRatio = (bcs - 5) * 0.1;
    return Math.max(0.3, roundTo(weight / (1 + excessRatio), 1));
  }
  const deficitRatio = (4 - bcs) * 0.08;
  return roundTo(weight / Math.max(0.65, 1 - deficitRatio), 1);
}

export function evaluateBcs(currentWeightKg, bcsScore, lifeStage = 'neutered_adult') {
  const bcs = clampBcs(bcsScore);
  const category = getBcsCategory(bcs);
  const idealWeightKg = calculateIdealWeightFromBcs(currentWeightKg, bcs);
  const weight = Number(currentWeightKg);
  const deltaKg = roundTo(idealWeightKg - weight, 1);
  const changePct = roundTo(((idealWeightKg - weight) / weight) * 100, 1);
  const isGrowth = isGrowthLifeStage(lifeStage);
  const canApplyWeightLoss = canApplyWeightLossFromBcs(bcs, lifeStage);

  return {
    bcs,
    category,
    idealWeightKg,
    deltaKg,
    changePct,
    isGrowth,
    canApplyWeightLoss,
    needsWeightLoss: canApplyWeightLoss
  };
}
