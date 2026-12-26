import {
  DEFAULT_FOOD_KCAL_PER_KG,
  clampBagWeightKg,
  formatFoodKcalForUnit,
  resolveSafeKcalPerKg,
  roundTo
} from '../core/pet-nutrition.mjs';
import { detectDefaultLang } from '../i18n/messages.mjs';

export {
  setPetFoodCalorie,
  setTransitionFoodCalorie,
  switchPetFoodCalorieUnit,
  switchTransitionCalorieUnit,
  syncProfileWeightToToday,
  upsertPetWeightRecord
} from '../core/pet-state-helpers.mjs';

export const STORAGE_KEY = 'grampet_beta_v1';

export function getTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultPet(overrides = {}, todayArg) {
  const today = overrides.today || todayArg || getTodayStr();
  const species = overrides.species === 'cat' ? 'cat' : 'dog';
  const defaultName = overrides.name || (species === 'cat' ? '루나' : '보리');
  const defaultWeight = roundTo(Number(overrides.weightKg) || (species === 'cat' ? 4.2 : 5.5), 2);
  const kcalUnit = overrides.kcalUnit === 'per100g' ? 'per100g' : 'perKg';
  const foodKcalPerKg = resolveSafeKcalPerKg(
    overrides.foodKcalPerKg,
    overrides.foodKcal,
    kcalUnit,
    DEFAULT_FOOD_KCAL_PER_KG
  );

  return {
    id: overrides.id || `pet_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: defaultName,
    species,
    lifeStage: overrides.lifeStage || 'neutered_adult',
    weightKg: defaultWeight,
    weightUnit: overrides.weightUnit || 'kg',
    targetWeightKg: overrides.targetWeightKg || Math.max(1, roundTo(defaultWeight * 0.9, 1)),
    foodName: overrides.foodName || '',
    foodKcalPerKg,
    foodKcal: formatFoodKcalForUnit(foodKcalPerKg, kcalUnit),
    kcalUnit,
    mealsPerDay: Number(overrides.mealsPerDay) || 2,
    mealsFedToday: 0,
    treatsToday: [],
    lastSnackDate: today,
    transition: {
      oldKcalPerKg: foodKcalPerKg,
      oldKcal: formatFoodKcalForUnit(foodKcalPerKg, 'perKg'),
      oldUnit: 'perKg',
      newKcalPerKg: 4050,
      newKcal: 4050,
      newUnit: 'perKg',
      days: 7,
      checkedDays: []
    },
    bag: { weightKg: 2.0, openedDate: today, freshLimitDays: 30 },
    weightHistory: [{ date: today, weightKg: defaultWeight }]
  };
}

export function createInitialState(lang) {
  const starterPet = createDefaultPet({ id: 'pet_default_1' });
  return {
    version: 1,
    lang: lang || detectDefaultLang(),
    activePetId: starterPet.id,
    pets: [starterPet],
    pro: { isPro: false, extraSlotsUnlocked: 0 }
  };
}

function getStorageBackend(customStorage) {
  if (customStorage) return customStorage;
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) return globalThis.localStorage;
  return null;
}

export function normalizeDailyLogs(state, today = getTodayStr()) {
  if (!state || !Array.isArray(state.pets)) return state;
  for (const pet of state.pets) {
    if (pet.lastSnackDate !== today) {
      pet.treatsToday = [];
      pet.mealsFedToday = 0;
      pet.lastSnackDate = today;
    }
    if (!Array.isArray(pet.treatsToday)) pet.treatsToday = [];
    pet.kcalUnit = pet.kcalUnit === 'per100g' ? 'per100g' : 'perKg';
    pet.foodKcalPerKg = resolveSafeKcalPerKg(pet.foodKcalPerKg, pet.foodKcal, pet.kcalUnit);
    pet.foodKcal = formatFoodKcalForUnit(pet.foodKcalPerKg, pet.kcalUnit);

    if (!pet.transition) {
      pet.transition = {
        oldKcalPerKg: pet.foodKcalPerKg,
        oldKcal: formatFoodKcalForUnit(pet.foodKcalPerKg, 'perKg'),
        oldUnit: 'perKg',
        newKcalPerKg: 4050,
        newKcal: 4050,
        newUnit: 'perKg',
        days: 7,
        checkedDays: []
      };
    } else {
      pet.transition.oldUnit = pet.transition.oldUnit === 'per100g' ? 'per100g' : 'perKg';
      pet.transition.newUnit = pet.transition.newUnit === 'per100g' ? 'per100g' : 'perKg';
      pet.transition.oldKcalPerKg = resolveSafeKcalPerKg(pet.transition.oldKcalPerKg, pet.transition.oldKcal, pet.transition.oldUnit, pet.foodKcalPerKg);
      pet.transition.oldKcal = formatFoodKcalForUnit(pet.transition.oldKcalPerKg, pet.transition.oldUnit);
      pet.transition.newKcalPerKg = resolveSafeKcalPerKg(pet.transition.newKcalPerKg, pet.transition.newKcal, pet.transition.newUnit, 4050);
      pet.transition.newKcal = formatFoodKcalForUnit(pet.transition.newKcalPerKg, pet.transition.newUnit);
    }

    const rawBag = Number(pet.bag?.weightKg);
    pet.bag = {
      weightKg: Number.isFinite(rawBag) && rawBag > 0 ? clampBagWeightKg(rawBag) : 2.0,
      openedDate: pet.bag?.openedDate || today,
      freshLimitDays: Number(pet.bag?.freshLimitDays) === 45 ? 45 : 30
    };

    if (!Array.isArray(pet.weightHistory)) {
      pet.weightHistory = [{ date: today, weightKg: roundTo(pet.weightKg || 4.5, 2) }];
    } else {
      pet.weightHistory.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    }
  }
  return state;
}

export function ensureTodayLogs(state, customStorage, today = getTodayStr()) {
  if (!state || !Array.isArray(state.pets)) return false;
  const needsRoll = state.pets.some((p) => p.lastSnackDate !== today);
  if (!needsRoll) return false;
  normalizeDailyLogs(state, today);
  saveState(state, customStorage);
  return true;
}

export function loadState(customStorage) {
  const backend = getStorageBackend(customStorage);
  if (!backend) return createInitialState();
  try {
    const raw = backend.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.pets) || parsed.pets.length === 0) return createInitialState();
    if (!parsed.pro || typeof parsed.pro !== 'object') parsed.pro = { isPro: false, extraSlotsUnlocked: 0 };
    return normalizeDailyLogs(parsed);
  } catch {
    return createInitialState();
  }
}

export function saveState(state, customStorage) {
  const backend = getStorageBackend(customStorage);
  if (!backend) return;
  try {
    backend.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch { /* Ignore quota errors cleanly */ }
}

export function getActivePet(state) {
  return state.pets.find((p) => p.id === state.activePetId) || state.pets[0];
}

export function exportStateJson(state) {
  const { pro: _omittedPro, ...safeData } = state || {};
  return JSON.stringify(safeData, null, 2);
}

export function parseImportedState(jsonText, currentPro = { isPro: false, extraSlotsUnlocked: 0 }) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.pets) || parsed.pets.length === 0) {
    throw new Error('Invalid GramPet state backup');
  }
  for (const pet of parsed.pets) {
    if (!pet.id || !pet.name || !Number.isFinite(Number(pet.weightKg)) || Number(pet.weightKg) <= 0) {
      throw new Error('Invalid pet record in backup');
    }
  }
  delete parsed.pro;
  parsed.pro = {
    isPro: Boolean(currentPro?.isPro),
    extraSlotsUnlocked: Math.max(0, Number(currentPro?.extraSlotsUnlocked) || 0)
  };
  return normalizeDailyLogs(parsed);
}

export function resetState(lang, customStorage, preservedPro) {
  const existing = preservedPro ?? loadState(customStorage)?.pro;
  const fresh = createInitialState(lang);
  fresh.pro = {
    isPro: Boolean(existing?.isPro),
    extraSlotsUnlocked: Math.max(0, Number(existing?.extraSlotsUnlocked) || 0)
  };
  saveState(fresh, customStorage);
  return fresh;
}
