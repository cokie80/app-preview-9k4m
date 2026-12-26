import {
  DEFAULT_FOOD_KCAL_PER_KG,
  formatFoodKcalForUnit,
  isValidFoodKcalInput,
  resolveSafeKcalPerKg,
  roundTo,
  toKcalPerKg
} from './pet-nutrition.mjs';

export function setPetFoodCalorie(pet, rawInput, unit = pet.kcalUnit) {
  const targetUnit = unit === 'per100g' ? 'per100g' : 'perKg';
  if (!isValidFoodKcalInput(rawInput, targetUnit)) {
    return { valid: false, foodKcalPerKg: pet.foodKcalPerKg };
  }
  const perKg = roundTo(toKcalPerKg(rawInput, targetUnit), 2);
  pet.kcalUnit = targetUnit;
  pet.foodKcalPerKg = perKg;
  pet.foodKcal = formatFoodKcalForUnit(perKg, targetUnit);
  return { valid: true, foodKcalPerKg: perKg };
}

export function switchPetFoodCalorieUnit(pet, nextUnit) {
  const targetUnit = nextUnit === 'per100g' ? 'per100g' : 'perKg';
  pet.foodKcalPerKg = resolveSafeKcalPerKg(pet.foodKcalPerKg, pet.foodKcal, pet.kcalUnit);
  pet.kcalUnit = targetUnit;
  pet.foodKcal = formatFoodKcalForUnit(pet.foodKcalPerKg, targetUnit);
  return pet.foodKcal;
}

export function setTransitionFoodCalorie(tr, slot, rawInput) {
  const isOld = slot === 'old';
  const unit = (isOld ? tr.oldUnit : tr.newUnit) === 'per100g' ? 'per100g' : 'perKg';
  if (!isValidFoodKcalInput(rawInput, unit)) {
    return { valid: false };
  }
  const perKg = roundTo(toKcalPerKg(rawInput, unit), 2);
  if (isOld) {
    tr.oldKcalPerKg = perKg;
    tr.oldKcal = formatFoodKcalForUnit(perKg, unit);
  } else {
    tr.newKcalPerKg = perKg;
    tr.newKcal = formatFoodKcalForUnit(perKg, unit);
  }
  return { valid: true, kcalPerKg: perKg };
}

export function switchTransitionCalorieUnit(tr, slot, nextUnit) {
  const isOld = slot === 'old';
  const targetUnit = nextUnit === 'per100g' ? 'per100g' : 'perKg';
  if (isOld) {
    tr.oldKcalPerKg = resolveSafeKcalPerKg(tr.oldKcalPerKg, tr.oldKcal, tr.oldUnit, DEFAULT_FOOD_KCAL_PER_KG);
    tr.oldUnit = targetUnit;
    tr.oldKcal = formatFoodKcalForUnit(tr.oldKcalPerKg, targetUnit);
    return tr.oldKcal;
  }
  tr.newKcalPerKg = resolveSafeKcalPerKg(tr.newKcalPerKg, tr.newKcal, tr.newUnit, 4050);
  tr.newUnit = targetUnit;
  tr.newKcal = formatFoodKcalForUnit(tr.newKcalPerKg, targetUnit);
  return tr.newKcal;
}

export function syncProfileWeightToToday(pet, weightKg, today) {
  const safeWeight = roundTo(Number(weightKg), 2);
  if (!Number.isFinite(safeWeight) || safeWeight <= 0) return pet;
  pet.weightKg = safeWeight;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(today || ''))) return pet;
  const list = Array.isArray(pet.weightHistory) ? pet.weightHistory.filter((item) => item.date !== today) : [];
  list.push({ date: today, weightKg: safeWeight });
  list.sort((a, b) => a.date.localeCompare(b.date));
  pet.weightHistory = list;
  return pet;
}

export function upsertPetWeightRecord(pet, { date, weightKg }, today) {
  const cleanDate = String(date || '').trim();
  const safeWeight = roundTo(Number(weightKg), 2);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate) || !Number.isFinite(safeWeight) || safeWeight <= 0) return pet;

  const list = Array.isArray(pet.weightHistory) ? [...pet.weightHistory] : [];
  if (
    list.length === 0 &&
    /^\d{4}-\d{2}-\d{2}$/.test(String(today || '')) &&
    cleanDate !== today &&
    Number.isFinite(Number(pet.weightKg)) &&
    pet.weightKg > 0
  ) {
    list.push({ date: today, weightKg: roundTo(pet.weightKg, 2) });
  }
  const filtered = list.filter((item) => item.date !== cleanDate);
  filtered.push({ date: cleanDate, weightKg: safeWeight });
  filtered.sort((a, b) => a.date.localeCompare(b.date));
  pet.weightHistory = filtered;

  const latest = filtered[filtered.length - 1];
  if (latest && latest.date === cleanDate) {
    pet.weightKg = latest.weightKg;
  }
  return pet;
}
