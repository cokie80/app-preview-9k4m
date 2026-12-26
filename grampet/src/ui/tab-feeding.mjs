import {
  PRESET_TREATS,
  calculateDailyFeeding,
  gramsToPaperCups,
  roundTo
} from '../core/pet-nutrition.mjs';
import { t } from '../i18n/messages.mjs';
import { ensureTodayLogs } from '../services/storage.mjs';
import { buildLiveBowlSvg } from './bowl-svg.mjs';
import { esc } from './dom.mjs';
import { bindPetProfileCardEvents, buildPetProfileCardHtml } from './pet-profile-card.mjs';

function computePetFeeding(pet) {
  const treatKcal = (pet.treatsToday || []).reduce((sum, item) => sum + (Number(item.kcal) || 0), 0);
  try {
    return calculateDailyFeeding({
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
  } catch {
    return null;
  }
}

function renderHeroMarkup(lang, pet, result) {
  if (!result) return '<p class="muted">—</p>';
  const allFed = pet.mealsFedToday >= result.mealsPerDay;
  const nextG = roundTo(result.nextMealGrams, 0);
  const cups = gramsToPaperCups(nextG);
  const deltaG = Math.round(result.nextMealDeltaGrams);

  let deltaBadge = '';
  if (!allFed) {
    if (deltaG < 0) {
      deltaBadge = `<span class="hero-delta num">${esc(t(lang, 'hero_delta_less', { delta: Math.abs(deltaG) }))}</span>`;
    } else if (deltaG > 0) {
      deltaBadge = `<span class="hero-delta num">${esc(t(lang, 'hero_delta_more', { delta: deltaG }))}</span>`;
    } else {
      deltaBadge = `<span class="hero-delta">${esc(t(lang, 'hero_delta_same'))}</span>`;
    }
  }

  return `
    <div class="hero-split">
      <div class="hero-copy">
        <p class="hero-eyebrow">${esc(t(lang, 'hero_next_meal_label'))}</p>
        <div class="hero-main num">
          ${allFed ? esc(t(lang, 'hero_all_fed')) : `${nextG}${esc(t(lang, 'hero_grams_unit'))}`}
          ${deltaBadge}
        </div>
        ${!allFed ? `<p class="hero-cup-guide num">${esc(t(lang, 'hero_paper_cup', { cups }))}</p>` : ''}
        <div class="hero-sub">
          <span class="num">${esc(t(lang, 'hero_daily_summary', {
            adjusted: roundTo(result.adjustedDailyGrams, 0),
            base: roundTo(result.baseDailyGrams, 0)
          }))}</span>
          <span class="num">${esc(t(lang, 'hero_energy_summary', {
            rer: Math.round(result.rer),
            mer: Math.round(result.mer)
          }))}</span>
        </div>
      </div>
      ${buildLiveBowlSvg(lang, result, allFed)}
    </div>
  `;
}

export function renderFeedingTab(container, { state, updatePet, saveAndRefresh, onOpenFoodDb, onOpenBcs }) {
  ensureTodayLogs(state);
  const { lang } = state;
  const pet = state.pets.find((p) => p.id === state.activePetId) || state.pets[0];
  const result = computePetFeeding(pet);
  const presets = PRESET_TREATS[pet.species] || PRESET_TREATS.dog;

  const pct = result ? Math.min(100, roundTo(result.treatRatioPct, 1)) : 0;
  const gaugeWidth = result ? Math.min(100, roundTo((result.treatRatioPct / 10) * 100, 1)) : 0;
  const gaugeClass = result?.isTreatOverLimit ? 'danger' : pct >= 8 ? 'warn' : '';

  container.innerHTML = `
    <section class="hero-card" id="hero-feeding-card" aria-live="polite">
      ${renderHeroMarkup(lang, pet, result)}
    </section>

    <section class="card">
      <h2 class="card-title">${esc(t(lang, 'card_treats_today'))}</h2>
      <div class="field">
        <div class="input-row" style="justify-content:space-between">
          <span class="field-label">${esc(t(lang, 'treat_limit_label'))}</span>
          <span class="field-label num">${esc(t(lang, 'treat_gauge_text', {
            kcal: roundTo(result?.treatKcal || 0, 1),
            max: Math.round(result?.treatMaxRecommendedKcal || 0),
            pct
          }))}</span>
        </div>
        <div class="gauge-track"><div class="gauge-fill ${gaugeClass}" style="width:${gaugeWidth}%"></div></div>
      </div>

      <div class="alert ${result?.isTreatOverLimit ? 'alert-danger' : 'alert-ok'}" style="margin-top:12px">
        ${esc(t(lang, result?.isTreatOverLimit ? 'treat_over_warning' : 'treat_ok_note'))}
      </div>

      <div class="treat-presets" style="margin-top:12px">
        ${presets.map((item) => `
          <button type="button" class="treat-btn" data-preset-treat="${esc(item.id)}" data-kcal="${item.kcal}">
            <span class="treat-name">+ ${esc(t(lang, item.key))}</span>
            <span class="treat-kcal num">${item.kcal} kcal</span>
          </button>
        `).join('')}
      </div>

      <details class="easy-fold">
        <summary>${esc(t(lang, 'fold_custom_treat'))}</summary>
        <div class="easy-fold-body">
          <form id="custom-treat-form" class="grid-2">
            <div class="field">
              <label class="field-label" for="treat-name">${esc(t(lang, 'label_custom_treat_name'))}</label>
              <input class="input" id="treat-name" maxlength="30" placeholder="${esc(t(lang, 'placeholder_treat_name'))}" />
            </div>
            <div class="field">
              <label class="field-label" for="treat-kcal">${esc(t(lang, 'label_custom_treat_kcal'))}</label>
              <div class="input-row">
                <input class="input num" id="treat-kcal" type="number" min="1" max="2000" step="1" required placeholder="25" />
                <button type="submit" class="btn btn-warm">${esc(t(lang, 'btn_add_treat'))}</button>
              </div>
            </div>
          </form>
        </div>
      </details>

      ${pet.treatsToday.length === 0 ? `<p class="muted" style="margin-top:12px">${esc(t(lang, 'empty_treats'))}</p>` : `
        <ul class="log-list">
          ${pet.treatsToday.map((item) => `
            <li class="log-item">
              <span>${esc(item.label)}</span>
              <span class="input-row">
                <strong class="num">${roundTo(item.kcal, 1)} kcal</strong>
                <button type="button" class="btn btn-sm" data-del-treat="${esc(item.id)}">${esc(t(lang, 'btn_delete'))}</button>
              </span>
            </li>
          `).join('')}
        </ul>
        <div style="margin-top:10px;text-align:right">
          <button type="button" class="btn btn-sm" id="btn-clear-treats">${esc(t(lang, 'btn_clear_treats'))}</button>
        </div>
      `}
    </section>

    ${buildPetProfileCardHtml(lang, pet)}

    <section class="card">
      <p class="muted" style="margin:0">${esc(t(lang, 'feeding_vet_disclaimer'))}</p>
    </section>
  `;

  const refreshHeroOnly = () => {
    const hero = container.querySelector('#hero-feeding-card');
    if (hero) hero.innerHTML = renderHeroMarkup(lang, pet, computePetFeeding(pet));
  };

  container.querySelectorAll('[data-preset-treat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ensureTodayLogs(state);
      const preset = presets.find((x) => x.id === btn.dataset.presetTreat);
      if (!preset) return;
      pet.treatsToday.push({
        id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        label: t(lang, preset.key),
        kcal: preset.kcal
      });
      saveAndRefresh();
    });
  });

  container.querySelector('#custom-treat-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    ensureTodayLogs(state);
    const label = container.querySelector('#treat-name').value.trim() || t(lang, 'treat_freeze_dried');
    const kcal = Number(container.querySelector('#treat-kcal').value);
    if (!Number.isFinite(kcal) || kcal <= 0) return;
    pet.treatsToday.push({ id: `tr_${Date.now()}`, label, kcal: Math.round(kcal) });
    saveAndRefresh();
  });

  container.querySelectorAll('[data-del-treat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ensureTodayLogs(state);
      pet.treatsToday = pet.treatsToday.filter((item) => item.id !== btn.dataset.delTreat);
      saveAndRefresh();
    });
  });

  container.querySelector('#btn-clear-treats')?.addEventListener('click', () => {
    ensureTodayLogs(state);
    pet.treatsToday = [];
    saveAndRefresh();
  });

  bindPetProfileCardEvents(container, {
    state,
    pet,
    updatePet,
    saveAndRefresh,
    refreshHeroOnly,
    onOpenFoodDb,
    onOpenBcs
  });
}
