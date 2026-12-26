import {
  MAX_BAG_WEIGHT_KG,
  MIN_BAG_WEIGHT_KG,
  calculateBagFreshness,
  calculateDailyFeeding,
  clampBagWeightKg,
  resolveSafeKcalPerKg,
  roundTo
} from '../core/pet-nutrition.mjs';
import { getAffiliateStores, t } from '../i18n/messages.mjs';
import { getTodayStr } from '../services/storage.mjs';
import { esc } from './dom.mjs';

export function renderFreshnessTab(container, { state, saveAndRefresh, showToast }) {
  const { lang } = state;
  const pet = state.pets.find((p) => p.id === state.activePetId) || state.pets[0];
  const bag = pet.bag;
  const today = getTodayStr();

  const rawBagWeight = Number(bag.weightKg);
  bag.weightKg = Number.isFinite(rawBagWeight) && rawBagWeight > 0 ? clampBagWeightKg(rawBagWeight) : 2.0;

  const safeFoodPerKg = resolveSafeKcalPerKg(pet.foodKcalPerKg, pet.foodKcal, pet.kcalUnit);
  const feeding = calculateDailyFeeding({
    species: pet.species,
    lifeStage: pet.lifeStage,
    weightKg: pet.weightKg,
    targetWeightKg: pet.targetWeightKg,
    foodKcalPerKg: safeFoodPerKg,
    mealsPerDay: pet.mealsPerDay,
    treatKcal: 0
  });

  const freshness = calculateBagFreshness({
    bagWeightKg: bag.weightKg,
    openedDate: bag.openedDate || today,
    todayDate: today,
    dailyGrams: feeding.baseDailyGrams,
    freshLimitDays: bag.freshLimitDays
  });

  const usedPct = Math.min(100, Math.max(0, roundTo((freshness.daysElapsed / freshness.freshLimitDays) * 100, 1)));
  const gaugeClass = freshness.isPastFreshLimit ? 'danger' : usedPct >= 75 ? 'warn' : '';
  const ddayText = freshness.freshDaysLeft >= 0
    ? t(lang, 'dday_left', { n: freshness.freshDaysLeft })
    : t(lang, 'dday_over', { n: Math.abs(freshness.freshDaysLeft) });

  const stores = getAffiliateStores(lang, pet.foodName, pet.species);

  container.innerHTML = `
    <section class="card">
      <h2 class="card-title">${esc(t(lang, 'card_freshness_setup'))}</h2>
      <div class="grid-2">
        <div class="field">
          <label class="field-label" for="bag-weight">${esc(t(lang, 'label_bag_weight'))}</label>
          <input class="input num" id="bag-weight" type="number" step="0.1" min="${MIN_BAG_WEIGHT_KG}" max="${MAX_BAG_WEIGHT_KG}" value="${freshness.bagWeightKg}" />
        </div>
        <div class="field">
          <label class="field-label" for="bag-opened">${esc(t(lang, 'label_opened_date'))}</label>
          <input class="input num" id="bag-opened" type="date" max="${today}" value="${esc(bag.openedDate)}" />
        </div>
      </div>
      <div class="field" style="margin-top:12px">
        <span class="field-label">${esc(t(lang, 'label_fresh_limit'))}</span>
        <div class="seg-group">
          <button type="button" class="seg-btn" data-fresh-limit="30" aria-pressed="${bag.freshLimitDays === 30}">${esc(t(lang, 'fresh_30_label'))}</button>
          <button type="button" class="seg-btn" data-fresh-limit="45" aria-pressed="${bag.freshLimitDays === 45}">${esc(t(lang, 'fresh_45_label'))}</button>
        </div>
      </div>

      <div class="field" style="margin-top:14px">
        <div class="input-row" style="justify-content:space-between">
          <span class="field-label">${esc(t(lang, 'stat_fresh_dday'))}</span>
          <strong class="num">${esc(ddayText)}</strong>
        </div>
        <div class="gauge-track"><div class="gauge-fill ${gaugeClass}" style="width:${usedPct}%"></div></div>
      </div>

      <div class="stat-grid" style="margin-top:14px">
        <div class="stat-box">
          <div class="stat-label">${esc(t(lang, 'stat_elapsed'))}</div>
          <div class="stat-value num">${esc(t(lang, 'days_value', { n: freshness.daysElapsed }))}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">${esc(t(lang, 'stat_remaining_bag'))}</div>
          <div class="stat-value num">${roundTo(freshness.estimatedRemainingGrams, 0)}g</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">${esc(t(lang, 'stat_finish_date'))}</div>
          <div class="stat-value num">${esc(freshness.finishDate)}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">${esc(t(lang, 'stat_fresh_dday'))}</div>
          <div class="stat-value num">${esc(freshness.freshDeadlineDate)}</div>
        </div>
      </div>

      ${freshness.willSpoilBeforeFinish ? `
        <div class="alert alert-danger" style="margin-top:12px">
          ${esc(t(lang, 'freshness_spoil_danger', {
            limit: freshness.freshLimitDays,
            waste: Math.round(freshness.spoilWasteGrams)
          }))}
        </div>
      ` : `
        <div class="alert alert-ok" style="margin-top:12px">
          ${esc(t(lang, 'freshness_spoil_ok', { deadline: freshness.freshDeadlineDate }))}
        </div>
      `}

      ${freshness.needReorderSoon ? `
        <div class="alert alert-warn" style="margin-top:10px">
          ${esc(t(lang, 'freshness_reorder_soon', { days: freshness.daysLeftInBag }))}
        </div>
      ` : ''}
    </section>

    <section class="card">
      <h2 class="card-title">${esc(t(lang, 'card_reorder_links'))}</h2>
      <div class="input-row">
        ${stores.map((store) => `
          <a class="btn btn-primary" href="${esc(store.url)}" target="_blank" rel="noopener noreferrer">
            ${esc(store.label)} ↗
          </a>
        `).join('')}
      </div>
      <p class="muted" style="margin:10px 0 0">${esc(t(lang, 'affiliate_disclosure_note'))}</p>
    </section>
  `;

  container.querySelector('#bag-weight')?.addEventListener('change', (e) => {
    const val = Number(e.target.value);
    if (!Number.isFinite(val) || val <= 0) {
      bag.weightKg = MIN_BAG_WEIGHT_KG;
      showToast?.(t(lang, 'toast_bag_weight_clamped'));
      saveAndRefresh();
      return;
    }
    const clamped = clampBagWeightKg(val);
    if (clamped !== val) {
      showToast?.(t(lang, 'toast_bag_weight_clamped'));
    }
    bag.weightKg = roundTo(clamped, 2);
    saveAndRefresh();
  });

  container.querySelector('#bag-opened')?.addEventListener('change', (e) => {
    if (e.target.value && /^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) {
      bag.openedDate = e.target.value;
      saveAndRefresh();
    }
  });

  container.querySelectorAll('[data-fresh-limit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      bag.freshLimitDays = Number(btn.dataset.freshLimit);
      saveAndRefresh();
    });
  });
}
