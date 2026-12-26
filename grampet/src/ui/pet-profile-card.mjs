import { getBcsCategory } from '../core/bcs-guide.mjs';
import {
  LIFE_STAGE_FACTORS,
  formatFoodKcalForUnit,
  kgToLb,
  lbToKg,
  roundTo
} from '../core/pet-nutrition.mjs';
import { t } from '../i18n/messages.mjs';
import {
  ensureTodayLogs,
  getTodayStr,
  setPetFoodCalorie,
  switchPetFoodCalorieUnit,
  syncProfileWeightToToday
} from '../services/storage.mjs';
import { esc } from './dom.mjs';
import { bookSearchIconSvg, clinicScaleIconSvg } from './icons.mjs';

export function buildPetProfileCardHtml(lang, pet) {
  const stages = Object.keys(LIFE_STAGE_FACTORS[pet.species] || LIFE_STAGE_FACTORS.dog);
  const weightDisplay = pet.weightUnit === 'lb' ? roundTo(kgToLb(pet.weightKg), 1) : roundTo(pet.weightKg, 1);
  const targetDisplay = pet.weightUnit === 'lb' ? roundTo(kgToLb(pet.targetWeightKg), 1) : roundTo(pet.targetWeightKg, 1);
  const isPer100g = pet.kcalUnit === 'per100g';
  const kcalDisplay = formatFoodKcalForUnit(pet.foodKcalPerKg ?? pet.foodKcal, pet.kcalUnit);
  const bcsLabel = pet.bcsScore
    ? t(lang, 'bcs_badge_label', { score: pet.bcsScore, cat: t(lang, `bcs_cat_${getBcsCategory(pet.bcsScore)}`) })
    : '';

  const summaryMeta = `${esc(pet.name)} · ${weightDisplay}${pet.weightUnit} · ${kcalDisplay} ${isPer100g ? 'kcal/100g' : 'kcal/kg'} · ${esc(t(lang, 'meals_unit', { n: pet.mealsPerDay }))}`;

  return `
    <details class="card easy-card-fold" id="pet-profile-fold" ${pet.lifeStage === 'weight_loss' ? 'open' : ''}>
      <summary>
        <div>
          <div class="easy-card-fold-title">${esc(t(lang, 'card_pet_profile'))}</div>
          <div class="easy-card-fold-sub num">${summaryMeta}</div>
        </div>
        <span class="easy-card-fold-pill">${esc(t(lang, 'fold_pet_profile_edit'))} ▾</span>
      </summary>
      <div class="easy-card-fold-inner">
        <div class="card-title">
          <h2>${esc(t(lang, 'card_pet_profile'))}</h2>
          <button type="button" class="btn btn-sm btn-clinic" id="btn-open-bcs">
            ${clinicScaleIconSvg()}
            <span>${esc(t(lang, 'btn_bcs_guide'))}</span>
          </button>
        </div>
      ${bcsLabel ? `<div class="bcs-status-pill">${esc(bcsLabel)}</div>` : ''}
      <div class="grid-2">
        <div class="field">
          <label class="field-label" for="pet-name">${esc(t(lang, 'label_pet_name'))}</label>
          <input class="input" id="pet-name" value="${esc(pet.name)}" maxlength="24" />
        </div>
        <div class="field">
          <span class="field-label">${esc(t(lang, 'label_species'))}</span>
          <div class="seg-group">
            <button type="button" class="seg-btn" data-species="dog" aria-pressed="${pet.species === 'dog'}">${esc(t(lang, 'species_dog'))}</button>
            <button type="button" class="seg-btn" data-species="cat" aria-pressed="${pet.species === 'cat'}">${esc(t(lang, 'species_cat'))}</button>
          </div>
        </div>
        <div class="field">
          <label class="field-label" for="pet-stage">${esc(t(lang, 'label_life_stage'))}</label>
          <select class="select" id="pet-stage">
            ${stages.map((st) => `<option value="${st}" ${pet.lifeStage === st ? 'selected' : ''}>${esc(t(lang, `stage_${st}`))}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="pet-weight">${esc(t(lang, 'label_weight'))}</label>
          <div class="input-row">
            <input class="input num" id="pet-weight" type="number" step="0.1" min="0.3" max="150" value="${weightDisplay}" />
            <div class="seg-group seg-group-unit">
              <button type="button" class="seg-btn" data-wunit="kg" aria-pressed="${pet.weightUnit === 'kg'}">kg</button>
              <button type="button" class="seg-btn" data-wunit="lb" aria-pressed="${pet.weightUnit === 'lb'}">lb</button>
            </div>
          </div>
        </div>
        ${pet.lifeStage === 'weight_loss' ? `
          <div class="field">
            <label class="field-label" for="pet-target-weight">${esc(t(lang, 'label_target_weight'))} (${pet.weightUnit})</label>
            <input class="input num" id="pet-target-weight" type="number" step="0.1" min="0.3" max="150" value="${targetDisplay}" />
          </div>
        ` : ''}
        <div class="field">
          <label class="field-label" for="food-name">${esc(t(lang, 'label_food_name'))}</label>
          <div class="input-row">
            <input class="input" id="food-name" value="${esc(pet.foodName)}" placeholder="${esc(t(lang, 'placeholder_food_name'))}" />
          </div>
          <button type="button" class="btn btn-sm btn-clinic" id="btn-open-food-db" style="align-self:flex-start;margin-top:4px">
            ${bookSearchIconSvg()}
            <span>${esc(t(lang, 'btn_pick_food_db'))}</span>
          </button>
        </div>
        <div class="field">
          <label class="field-label" for="food-kcal">${esc(t(lang, 'label_food_kcal'))}</label>
          <div class="input-row">
            <input
              class="input num"
              id="food-kcal"
              type="number"
              step="${isPer100g ? '0.1' : '1'}"
              min="${isPer100g ? '150' : '1500'}"
              max="${isPer100g ? '700' : '7000'}"
              value="${kcalDisplay}"
            />
            <div class="seg-group seg-group-unit">
              <button type="button" class="seg-btn" data-kunit="perKg" aria-pressed="${!isPer100g}">${esc(t(lang, 'unit_per_kg'))}</button>
              <button type="button" class="seg-btn" data-kunit="per100g" aria-pressed="${isPer100g}">${esc(t(lang, 'unit_per_100g'))}</button>
            </div>
          </div>
          <div class="alert alert-danger" id="food-kcal-error" role="alert" hidden></div>
        </div>
        <div class="field">
          <label class="field-label" for="meals-per-day">${esc(t(lang, 'label_meals_per_day'))}</label>
          <select class="select num" id="meals-per-day">
            ${[1, 2, 3, 4].map((n) => `<option value="${n}" ${pet.mealsPerDay === n ? 'selected' : ''}>${esc(t(lang, 'meals_unit', { n }))}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="meals-fed">${esc(t(lang, 'label_meals_fed'))}</label>
          <select class="select num" id="meals-fed">
            ${Array.from({ length: pet.mealsPerDay + 1 }, (_, n) => `<option value="${n}" ${pet.mealsFedToday === n ? 'selected' : ''}>${esc(t(lang, 'meals_unit', { n }))}</option>`).join('')}
          </select>
        </div>
      </div>
      </div>
    </details>
  `;
}

export function bindPetProfileCardEvents(container, { state, pet, updatePet, saveAndRefresh, refreshHeroOnly, onOpenFoodDb, onOpenBcs }) {
  const lang = state?.lang || 'ko';
  container.querySelector('#btn-open-food-db')?.addEventListener('click', () => onOpenFoodDb?.());
  container.querySelector('#btn-open-bcs')?.addEventListener('click', () => onOpenBcs?.());

  container.querySelector('#pet-name')?.addEventListener('input', (e) => {
    pet.name = e.target.value.trim() || pet.name;
    updatePet(pet, false);
  });
  container.querySelector('#pet-name')?.addEventListener('change', () => saveAndRefresh());

  container.querySelectorAll('[data-species]').forEach((btn) => {
    btn.addEventListener('click', () => {
      pet.species = btn.dataset.species;
      if (!LIFE_STAGE_FACTORS[pet.species][pet.lifeStage]) pet.lifeStage = 'neutered_adult';
      saveAndRefresh();
    });
  });

  container.querySelector('#pet-stage')?.addEventListener('change', (e) => {
    pet.lifeStage = e.target.value;
    saveAndRefresh();
  });

  container.querySelector('#pet-weight')?.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    if (Number.isFinite(val) && val >= 0.2 && val <= 200) {
      const kg = pet.weightUnit === 'lb' ? lbToKg(val) : val;
      syncProfileWeightToToday(pet, kg, getTodayStr());
      updatePet(pet, true);
      refreshHeroOnly();
    }
  });

  container.querySelector('#pet-target-weight')?.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    if (Number.isFinite(val) && val >= 0.2 && val <= 200) {
      pet.targetWeightKg = pet.weightUnit === 'lb' ? lbToKg(val) : val;
      updatePet(pet, true);
      refreshHeroOnly();
    }
  });

  container.querySelectorAll('[data-wunit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      pet.weightUnit = btn.dataset.wunit;
      saveAndRefresh();
    });
  });

  container.querySelector('#food-name')?.addEventListener('change', (e) => {
    pet.foodName = e.target.value.trim();
    saveAndRefresh();
  });

  const kcalErrorEl = container.querySelector('#food-kcal-error');
  container.querySelector('#food-kcal')?.addEventListener('input', (e) => {
    const res = setPetFoodCalorie(pet, e.target.value, pet.kcalUnit);
    if (!res.valid) {
      if (kcalErrorEl) {
        const errKey = pet.kcalUnit === 'per100g' ? 'food_kcal_range_error_100g' : 'food_kcal_range_error_kg';
        const fallback = formatFoodKcalForUnit(pet.foodKcalPerKg, pet.kcalUnit);
        kcalErrorEl.textContent = t(lang, errKey, { fallback });
        kcalErrorEl.hidden = false;
      }
      refreshHeroOnly();
      return;
    }
    if (kcalErrorEl) kcalErrorEl.hidden = true;
    updatePet(pet, true);
    refreshHeroOnly();
  });

  container.querySelectorAll('[data-kunit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextUnit = btn.dataset.kunit;
      if (nextUnit === pet.kcalUnit) return;
      switchPetFoodCalorieUnit(pet, nextUnit);
      saveAndRefresh();
    });
  });

  container.querySelector('#meals-per-day')?.addEventListener('change', (e) => {
    pet.mealsPerDay = Number(e.target.value);
    pet.mealsFedToday = Math.min(pet.mealsFedToday, pet.mealsPerDay);
    saveAndRefresh();
  });

  container.querySelector('#meals-fed')?.addEventListener('change', (e) => {
    if (state) ensureTodayLogs(state);
    pet.mealsFedToday = Number(e.target.value);
    saveAndRefresh();
  });
}
