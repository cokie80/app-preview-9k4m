export const LB_TO_KG = 0.45359237;
export const PAPER_CUP_GRAMS = 78;
export const MIN_FOOD_KCAL_PER_KG = 1500;
export const MAX_FOOD_KCAL_PER_KG = 7000;
export const DEFAULT_FOOD_KCAL_PER_KG = 3750;

export function gramsToPaperCups(grams, gramsPerCup = PAPER_CUP_GRAMS) {
  const g = Number(grams);
  const cup = Number(gramsPerCup) || PAPER_CUP_GRAMS;
  if (!Number.isFinite(g) || g <= 0) return 0;
  return roundTo(g / cup, 1);
}

export const LIFE_STAGE_FACTORS = Object.freeze({
  dog: Object.freeze({
    neutered_adult: 1.6,
    intact_adult: 1.8,
    less_active: 1.2,
    weight_loss: 1.0,
    senior: 1.3,
    puppy_young: 3.0,
    puppy_older: 2.0
  }),
  cat: Object.freeze({
    neutered_adult: 1.2,
    intact_adult: 1.4,
    less_active: 1.0,
    weight_loss: 0.8,
    senior: 1.1,
    kitten_young: 2.5,
    kitten_mid: 2.0,
    kitten_older: 1.5
  })
});

export const PRESET_TREATS = Object.freeze({
  dog: [
    { id: 'freeze_dried', key: 'treat_freeze_dried', kcal: 15 },
    { id: 'dental_chew', key: 'treat_dental_chew', kcal: 55 },
    { id: 'jerky', key: 'treat_jerky', kcal: 35 },
    { id: 'puree', key: 'treat_puree', kcal: 12 }
  ],
  cat: [
    { id: 'puree', key: 'treat_puree', kcal: 8 },
    { id: 'freeze_dried', key: 'treat_freeze_dried', kcal: 10 },
    { id: 'dental_chew', key: 'treat_cat_crunch', kcal: 15 },
    { id: 'jerky', key: 'treat_steamed_meat', kcal: 25 }
  ]
});

export function lbToKg(lb) {
  const num = Number(lb);
  if (!Number.isFinite(num) || num < 0) return 0;
  return num * LB_TO_KG;
}

export function kgToLb(kg) {
  const num = Number(kg);
  if (!Number.isFinite(num) || num < 0) return 0;
  return num / LB_TO_KG;
}

export function roundTo(value, decimals = 1) {
  const factor = Math.pow(10, decimals);
  return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
}

export function toKcalPerKg(foodKcal, kcalUnit = 'perKg') {
  const kcal = Number(foodKcal);
  if (!Number.isFinite(kcal) || kcal <= 0) {
    throw new RangeError('foodKcal must be a positive number');
  }
  return kcalUnit === 'per100g' ? kcal * 10 : kcal;
}

export function isValidFoodKcalInput(foodKcal, kcalUnit = 'perKg') {
  const kcal = Number(foodKcal);
  if (!Number.isFinite(kcal) || kcal <= 0) return false;
  const perKg = kcalUnit === 'per100g' ? kcal * 10 : kcal;
  return perKg >= MIN_FOOD_KCAL_PER_KG && perKg <= MAX_FOOD_KCAL_PER_KG;
}

export function clampFoodKcalPerKg(kcalPerKg, fallback = DEFAULT_FOOD_KCAL_PER_KG) {
  const num = Number(kcalPerKg);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.min(MAX_FOOD_KCAL_PER_KG, Math.max(MIN_FOOD_KCAL_PER_KG, roundTo(num, 2)));
}

export function formatFoodKcalForUnit(kcalPerKg, kcalUnit = 'perKg') {
  const safePerKg = clampFoodKcalPerKg(kcalPerKg);
  return kcalUnit === 'per100g' ? roundTo(safePerKg / 10, 2) : roundTo(safePerKg, 1);
}

export function resolveSafeKcalPerKg(kcalPerKg, legacyFoodKcal, kcalUnit = 'perKg', fallback = DEFAULT_FOOD_KCAL_PER_KG) {
  if (isValidFoodKcalInput(kcalPerKg, 'perKg')) return roundTo(Number(kcalPerKg), 2);
  if (isValidFoodKcalInput(legacyFoodKcal, kcalUnit)) return roundTo(toKcalPerKg(legacyFoodKcal, kcalUnit), 2);
  return fallback;
}

export function calculateDailyFeeding(params) {
  const species = params?.species === 'cat' ? 'cat' : 'dog';
  const stageMap = LIFE_STAGE_FACTORS[species];
  const lifeStage = params?.lifeStage;
  const factor = stageMap[lifeStage];
  if (!factor) {
    throw new RangeError(`Unsupported lifeStage "${lifeStage}" for ${species}`);
  }

  const weightKg = Number(params.weightKg);
  if (!Number.isFinite(weightKg) || weightKg <= 0) {
    throw new RangeError('weightKg must be a positive number');
  }

  const targetWeightKg = Number(params.targetWeightKg);
  const effectiveWeightKg =
    lifeStage === 'weight_loss' && Number.isFinite(targetWeightKg) && targetWeightKg > 0
      ? targetWeightKg
      : weightKg;

  const rawPerKg = params.foodKcalPerKg !== undefined
    ? Number(params.foodKcalPerKg)
    : toKcalPerKg(params.foodKcal, params.kcalUnit);
  if (!Number.isFinite(rawPerKg) || rawPerKg <= 0) {
    throw new RangeError('foodKcal must be a positive number');
  }
  const kcalPerKg = clampFoodKcalPerKg(rawPerKg);

  const mealsPerDay = Math.max(1, Math.round(Number(params.mealsPerDay) || 2));
  const mealsFedToday = Math.min(mealsPerDay, Math.max(0, Math.floor(Number(params.mealsFedToday) || 0)));
  const treatKcal = Math.max(0, Number(params.treatKcal) || 0);

  const rer = 70 * Math.pow(effectiveWeightKg, 0.75);
  const mer = rer * factor;
  const baseDailyGrams = (mer / kcalPerKg) * 1000;
  const basePerMealGrams = baseDailyGrams / mealsPerDay;

  const remainingKcal = Math.max(0, mer - treatKcal);
  const adjustedDailyGrams = (remainingKcal / kcalPerKg) * 1000;

  const mealsLeft = Math.max(1, mealsPerDay - mealsFedToday);
  const alreadyFedGrams = basePerMealGrams * mealsFedToday;
  const remainingFoodGramsToday = Math.max(0, adjustedDailyGrams - alreadyFedGrams);
  const nextMealGrams = mealsFedToday >= mealsPerDay ? 0 : remainingFoodGramsToday / mealsLeft;
  const nextMealDeltaGrams = nextMealGrams - basePerMealGrams;

  const treatRatioPct = mer > 0 ? (treatKcal / mer) * 100 : 0;
  const treatMaxRecommendedKcal = mer * 0.1;
  const isTreatOverLimit = treatRatioPct > 10;

  return {
    species,
    lifeStage,
    effectiveWeightKg,
    factor,
    rer,
    mer,
    kcalPerKg,
    baseDailyGrams,
    basePerMealGrams,
    treatKcal,
    remainingKcal,
    adjustedDailyGrams,
    mealsPerDay,
    mealsFedToday,
    mealsLeft,
    remainingFoodGramsToday,
    nextMealGrams,
    nextMealDeltaGrams,
    treatRatioPct,
    treatMaxRecommendedKcal,
    isTreatOverLimit
  };
}

const TRANSITION_CURVES = {
  7: [0.25, 0.25, 0.5, 0.5, 0.75, 0.75, 1.0],
  10: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0],
  14: [0.1, 0.1, 0.25, 0.25, 0.4, 0.4, 0.55, 0.55, 0.75, 0.75, 0.9, 0.9, 1.0, 1.0]
};

export function generateTransitionPlan({ mer, oldKcalPerKg, newKcalPerKg, days = 7, mealsPerDay = 2 }) {
  const safeMer = Number(mer);
  const rawOld = Number(oldKcalPerKg);
  const rawNew = Number(newKcalPerKg);
  const totalDays = Math.max(2, Math.round(Number(days) || 7));
  const meals = Math.max(1, Math.round(Number(mealsPerDay) || 2));

  if (!Number.isFinite(safeMer) || safeMer <= 0) {
    throw new RangeError('mer must be a positive number');
  }
  if (!Number.isFinite(rawOld) || rawOld <= 0 || !Number.isFinite(rawNew) || rawNew <= 0) {
    throw new RangeError('oldKcalPerKg and newKcalPerKg must be positive numbers');
  }

  const oldDensity = clampFoodKcalPerKg(rawOld);
  const newDensity = clampFoodKcalPerKg(rawNew);
  const preset = TRANSITION_CURVES[totalDays];
  const schedule = [];

  for (let i = 0; i < totalDays; i++) {
    const newPct = preset ? preset[i] : (i + 1) / totalDays;
    const oldPct = Math.max(0, 1 - newPct);
    const oldKcal = safeMer * oldPct;
    const newKcal = safeMer * newPct;

    const oldDailyGrams = (oldKcal / oldDensity) * 1000;
    const newDailyGrams = (newKcal / newDensity) * 1000;
    const totalKcal = (oldDailyGrams * oldDensity + newDailyGrams * newDensity) / 1000;

    schedule.push({
      day: i + 1,
      oldPct: Math.round(oldPct * 100),
      newPct: Math.round(newPct * 100),
      oldDailyGrams,
      newDailyGrams,
      oldPerMealGrams: oldDailyGrams / meals,
      newPerMealGrams: newDailyGrams / meals,
      totalDailyGrams: oldDailyGrams + newDailyGrams,
      totalKcal
    });
  }

  return schedule;
}

export { MAX_BAG_WEIGHT_KG, MIN_BAG_WEIGHT_KG, calculateBagFreshness, clampBagWeightKg } from './freshness.mjs';
