const MS_PER_DAY = 86400000;
const MAX_SAFE_FINISH_DAYS = 36500;

export const MIN_BAG_WEIGHT_KG = 0.2;
export const MAX_BAG_WEIGHT_KG = 30;

export function clampBagWeightKg(bagWeightKg) {
  const weightKg = Number(bagWeightKg);
  if (!Number.isFinite(weightKg) || weightKg <= 0) {
    throw new RangeError('bagWeightKg must be a positive number');
  }
  return Math.min(MAX_BAG_WEIGHT_KG, Math.max(MIN_BAG_WEIGHT_KG, weightKg));
}

function parseUtcDate(dateStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim());
  if (!match) {
    throw new RangeError(`Invalid date format "${dateStr}". Expected YYYY-MM-DD`);
  }
  const ms = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (!Number.isFinite(ms)) {
    throw new RangeError(`Out-of-range date "${dateStr}"`);
  }
  return ms;
}

function formatUtcDate(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

export function calculateBagFreshness({
  bagWeightKg,
  openedDate,
  todayDate,
  dailyGrams,
  freshLimitDays = 30
}) {
  const weightKg = clampBagWeightKg(bagWeightKg);
  const daily = Number(dailyGrams);
  const limitDays = Math.min(365, Math.max(1, Math.round(Number(freshLimitDays) || 30)));

  if (!Number.isFinite(daily) || daily <= 0) {
    throw new RangeError('dailyGrams must be a positive number');
  }

  const openedMs = parseUtcDate(openedDate);
  const todayMs = parseUtcDate(todayDate);

  const daysElapsed = Math.max(0, Math.round((todayMs - openedMs) / MS_PER_DAY));
  const freshDaysLeft = limitDays - daysElapsed;
  const isPastFreshLimit = freshDaysLeft < 0;

  const bagTotalGrams = weightKg * 1000;
  const totalDaysToFinish = Math.min(MAX_SAFE_FINISH_DAYS, Math.ceil(bagTotalGrams / daily));
  const estimatedRemainingGrams = Math.max(0, bagTotalGrams - daysElapsed * daily);
  const daysLeftInBag = Math.min(MAX_SAFE_FINISH_DAYS, Math.ceil(estimatedRemainingGrams / daily));

  const finishDate = formatUtcDate(openedMs + totalDaysToFinish * MS_PER_DAY);
  const freshDeadlineDate = formatUtcDate(openedMs + limitDays * MS_PER_DAY);

  const willSpoilBeforeFinish = totalDaysToFinish > limitDays;
  const spoilWasteGrams = willSpoilBeforeFinish
    ? Math.max(0, bagTotalGrams - limitDays * daily)
    : 0;
  const needReorderSoon = daysLeftInBag <= 5;

  return {
    bagWeightKg: weightKg,
    bagTotalGrams,
    daysElapsed,
    freshLimitDays: limitDays,
    freshDaysLeft,
    isPastFreshLimit,
    totalDaysToFinish,
    estimatedRemainingGrams,
    daysLeftInBag,
    finishDate,
    freshDeadlineDate,
    willSpoilBeforeFinish,
    spoilWasteGrams,
    needReorderSoon
  };
}
