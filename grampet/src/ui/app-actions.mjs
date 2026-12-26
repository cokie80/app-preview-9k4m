import { canApplyWeightLossFromBcs } from '../core/bcs-guide.mjs';
import { calculateDailyFeeding, formatFoodKcalForUnit, roundTo } from '../core/pet-nutrition.mjs';
import { t } from '../i18n/messages.mjs';
import { ensureTodayLogs, getActivePet, saveState } from '../services/storage.mjs';

export function applyBcsWeightLossToPet(pet, { bcs, idealWeightKg } = {}) {
  if (!pet || !canApplyWeightLossFromBcs(bcs, pet.lifeStage)) {
    return false;
  }
  const target = Number(idealWeightKg);
  if (!Number.isFinite(target) || target <= 0) {
    return false;
  }
  pet.bcsScore = bcs;
  pet.targetWeightKg = target;
  pet.lifeStage = 'weight_loss';
  return true;
}

export function openFoodDbForProfile({ state, modals, saveAndRefresh, showToast }) {
  const pet = getActivePet(state);
  modals.openFoodDbModal(state.lang, {
    initialSpecies: pet.species,
    onSelect: ({ name, kcalPerKg }) => {
      pet.foodName = name;
      pet.foodKcalPerKg = kcalPerKg;
      pet.foodKcal = formatFoodKcalForUnit(kcalPerKg, pet.kcalUnit);
      saveAndRefresh();
      showToast(t(state.lang, 'toast_food_selected', { name, kcal: kcalPerKg }));
    }
  });
}

export function openFoodDbForTransition({ state, modals, saveAndRefresh, showToast }, slot) {
  const pet = getActivePet(state);
  modals.openFoodDbModal(state.lang, {
    initialSpecies: pet.species,
    onSelect: ({ name, kcalPerKg }) => {
      if (slot === 'old') {
        pet.transition.oldKcalPerKg = kcalPerKg;
        pet.transition.oldKcal = formatFoodKcalForUnit(kcalPerKg, pet.transition.oldUnit);
        pet.transition.oldFoodName = name;
      } else {
        pet.transition.newKcalPerKg = kcalPerKg;
        pet.transition.newKcal = formatFoodKcalForUnit(kcalPerKg, pet.transition.newUnit);
        pet.transition.newFoodName = name;
      }
      saveAndRefresh();
      showToast(t(state.lang, 'toast_food_selected', { name, kcal: kcalPerKg }));
    }
  });
}

export function openBcsFlow({ state, modals, saveAndRefresh, showToast }) {
  const pet = getActivePet(state);
  modals.openBcsModal(state.lang, {
    pet,
    onApply: ({ bcs, idealWeightKg }) => {
      if (!canApplyWeightLossFromBcs(bcs, pet.lifeStage)) return;
      if (!applyBcsWeightLossToPet(pet, { bcs, idealWeightKg })) return;
      saveAndRefresh();
      showToast(t(state.lang, 'toast_bcs_applied', { score: bcs, ideal: idealWeightKg }));
    }
  });
}

export function addSafetyFoodAsTreat({ state, showToast }, foodItem) {
  ensureTodayLogs(state);
  const pet = getActivePet(state);
  const name = foodItem.names[state.lang] || foodItem.names.ko;
  const kcal = Number(foodItem.kcalPer10g) || 0;
  if (kcal <= 0) return;

  pet.treatsToday.push({
    id: `sf_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    label: `${name} (10g)`,
    kcal
  });
  saveState(state);

  const treatKcal = pet.treatsToday.reduce((sum, item) => sum + (Number(item.kcal) || 0), 0);
  const feeding = calculateDailyFeeding({
    species: pet.species,
    lifeStage: pet.lifeStage,
    weightKg: pet.weightKg,
    targetWeightKg: pet.targetWeightKg,
    foodKcalPerKg: pet.foodKcalPerKg,
    foodKcal: pet.foodKcal,
    kcalUnit: pet.kcalUnit,
    mealsPerDay: pet.mealsPerDay,
    mealsFedToday: pet.mealsFedToday,
    treatKcal
  });
  showToast(t(state.lang, 'toast_safety_added', { name, kcal, next: roundTo(feeding.nextMealGrams, 0) }));
}
