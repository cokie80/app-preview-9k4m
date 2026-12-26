import {
  calculateDailyFeeding,
  formatFoodKcalForUnit,
  generateTransitionPlan,
  resolveSafeKcalPerKg,
  roundTo
} from '../core/pet-nutrition.mjs';
import { t } from '../i18n/messages.mjs';
import {
  setTransitionFoodCalorie,
  switchTransitionCalorieUnit
} from '../services/storage.mjs';
import { esc } from './dom.mjs';
import { bookSearchIconSvg } from './icons.mjs';

function formatClipboardSchedule(lang, pet, schedule, mer) {
  const lines = [
    `[GramPet] ${pet.name} - ${t(lang, 'card_transition_setup')} (${Math.round(mer)} kcal/day)`,
    ''
  ];
  for (const row of schedule) {
    lines.push(
      `Day ${row.day} (${row.oldPct}%/${row.newPct}%): ` +
      `${t(lang, 'col_old_grams')} ${roundTo(row.oldDailyGrams, 0)}g (${roundTo(row.oldPerMealGrams, 0)}g/meal) + ` +
      `${t(lang, 'col_new_grams')} ${roundTo(row.newDailyGrams, 0)}g (${roundTo(row.newPerMealGrams, 0)}g/meal)`
    );
  }
  return lines.join('\n');
}

export function renderTransitionTab(container, { state, updatePet, saveAndRefresh, showToast, onOpenFoodDbForTransition }) {
  const { lang } = state;
  const pet = state.pets.find((p) => p.id === state.activePetId) || state.pets[0];
  const tr = pet.transition;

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

  const oldDensity = resolveSafeKcalPerKg(tr.oldKcalPerKg, tr.oldKcal, tr.oldUnit, safeFoodPerKg);
  const newDensity = resolveSafeKcalPerKg(tr.newKcalPerKg, tr.newKcal, tr.newUnit, 4050);
  tr.oldKcalPerKg = oldDensity;
  tr.newKcalPerKg = newDensity;

  const oldIs100g = tr.oldUnit === 'per100g';
  const newIs100g = tr.newUnit === 'per100g';
  const oldDisplay = formatFoodKcalForUnit(oldDensity, tr.oldUnit);
  const newDisplay = formatFoodKcalForUnit(newDensity, tr.newUnit);

  const schedule = generateTransitionPlan({
    mer: feeding.mer,
    oldKcalPerKg: oldDensity,
    newKcalPerKg: newDensity,
    days: tr.days,
    mealsPerDay: pet.mealsPerDay
  });
  const checkedSet = new Set(tr.checkedDays || []);

  container.innerHTML = `
    <section class="card">
      <h2 class="card-title">${esc(t(lang, 'card_transition_setup'))}</h2>
      <div class="grid-2">
        <div class="field">
          <label class="field-label" for="tr-old-kcal">${esc(t(lang, 'label_old_food_kcal'))}</label>
          <div class="input-row">
            <input class="input num" id="tr-old-kcal" type="number" step="${oldIs100g ? '0.1' : '1'}" min="${oldIs100g ? '150' : '1500'}" max="${oldIs100g ? '700' : '7000'}" value="${oldDisplay}" />
            <div class="seg-group seg-group-unit">
              <button type="button" class="seg-btn" data-tr-old-unit="perKg" aria-pressed="${!oldIs100g}">${esc(t(lang, 'unit_per_kg'))}</button>
              <button type="button" class="seg-btn" data-tr-old-unit="per100g" aria-pressed="${oldIs100g}">${esc(t(lang, 'unit_per_100g'))}</button>
            </div>
          </div>
          <div class="alert alert-danger" id="tr-old-error" role="alert" hidden></div>
          <button type="button" class="btn btn-sm btn-clinic" id="btn-pick-old-db" style="align-self:flex-start">
            ${bookSearchIconSvg()}
            <span>${esc(t(lang, 'btn_pick_old_food_db'))}${tr.oldFoodName ? ` · ${esc(tr.oldFoodName)}` : ''}</span>
          </button>
        </div>
        <div class="field">
          <label class="field-label" for="tr-new-kcal">${esc(t(lang, 'label_new_food_kcal'))}</label>
          <div class="input-row">
            <input class="input num" id="tr-new-kcal" type="number" step="${newIs100g ? '0.1' : '1'}" min="${newIs100g ? '150' : '1500'}" max="${newIs100g ? '700' : '7000'}" value="${newDisplay}" />
            <div class="seg-group seg-group-unit">
              <button type="button" class="seg-btn" data-tr-new-unit="perKg" aria-pressed="${!newIs100g}">${esc(t(lang, 'unit_per_kg'))}</button>
              <button type="button" class="seg-btn" data-tr-new-unit="per100g" aria-pressed="${newIs100g}">${esc(t(lang, 'unit_per_100g'))}</button>
            </div>
          </div>
          <div class="alert alert-danger" id="tr-new-error" role="alert" hidden></div>
          <button type="button" class="btn btn-sm btn-clinic" id="btn-pick-new-db" style="align-self:flex-start">
            ${bookSearchIconSvg()}
            <span>${esc(t(lang, 'btn_pick_new_food_db'))}${tr.newFoodName ? ` · ${esc(tr.newFoodName)}` : ''}</span>
          </button>
        </div>
      </div>

      <div class="field" style="margin-top:12px">
        <span class="field-label">${esc(t(lang, 'label_transition_days'))}</span>
        <div class="seg-group">
          <button type="button" class="seg-btn" data-tr-days="7" aria-pressed="${tr.days === 7}">${esc(t(lang, 'days_7_label'))}</button>
          <button type="button" class="seg-btn" data-tr-days="10" aria-pressed="${tr.days === 10}">${esc(t(lang, 'days_10_label'))}</button>
          <button type="button" class="seg-btn" data-tr-days="14" aria-pressed="${tr.days === 14}">${esc(t(lang, 'days_14_label'))}</button>
        </div>
      </div>

      <div class="alert alert-ok" style="margin-top:12px">
        <span class="num">${esc(t(lang, 'transition_calorie_note', { mer: Math.round(feeding.mer) }))}</span>
      </div>

      <div class="input-row" style="margin-top:12px">
        <button type="button" class="btn btn-primary" id="btn-copy-tr">${esc(t(lang, 'btn_copy_schedule'))}</button>
        <button type="button" class="btn" id="btn-reset-tr-checks">${esc(t(lang, 'btn_reset_checks'))}</button>
      </div>
    </section>

    <section class="card">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${esc(t(lang, 'col_done'))}</th>
              <th>${esc(t(lang, 'col_day'))}</th>
              <th>${esc(t(lang, 'col_ratio'))}</th>
              <th>${esc(t(lang, 'col_old_grams'))}</th>
              <th>${esc(t(lang, 'col_new_grams'))}</th>
            </tr>
          </thead>
          <tbody>
            ${schedule.map((row) => {
              const isDone = checkedSet.has(row.day);
              return `
                <tr class="${isDone ? 'row-done' : ''}">
                  <td><input type="checkbox" data-tr-check="${row.day}" aria-label="Day ${row.day}" ${isDone ? 'checked' : ''} /></td>
                  <td class="num"><strong>D${row.day}</strong></td>
                  <td class="num">${row.oldPct}/${row.newPct}%</td>
                  <td class="num">
                    <strong>${roundTo(row.oldDailyGrams, 0)}g</strong>
                    <div class="muted">${esc(t(lang, 'per_meal_sub', { g: roundTo(row.oldPerMealGrams, 0) }))}</div>
                  </td>
                  <td class="num">
                    <strong>${roundTo(row.newDailyGrams, 0)}g</strong>
                    <div class="muted">${esc(t(lang, 'per_meal_sub', { g: roundTo(row.newPerMealGrams, 0) }))}</div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;

  container.querySelector('#btn-pick-old-db')?.addEventListener('click', () => onOpenFoodDbForTransition?.('old'));
  container.querySelector('#btn-pick-new-db')?.addEventListener('click', () => onOpenFoodDbForTransition?.('new'));

  const bindTrCalorie = (inputId, errorId, slot) => {
    const inputEl = container.querySelector(inputId);
    const errEl = container.querySelector(errorId);
    const unit = slot === 'old' ? tr.oldUnit : tr.newUnit;
    const fallbackPerKg = slot === 'old' ? oldDensity : newDensity;

    inputEl?.addEventListener('input', (e) => {
      const res = setTransitionFoodCalorie(tr, slot, e.target.value);
      if (!res.valid) {
        if (errEl) {
          const errKey = unit === 'per100g' ? 'food_kcal_range_error_100g' : 'food_kcal_range_error_kg';
          errEl.textContent = t(lang, errKey, { fallback: formatFoodKcalForUnit(fallbackPerKg, unit) });
          errEl.hidden = false;
        }
        return;
      }
      if (errEl) errEl.hidden = true;
      updatePet(pet, true);
    });

    inputEl?.addEventListener('change', (e) => {
      const res = setTransitionFoodCalorie(tr, slot, e.target.value);
      if (res.valid) saveAndRefresh();
    });
  };

  bindTrCalorie('#tr-old-kcal', '#tr-old-error', 'old');
  bindTrCalorie('#tr-new-kcal', '#tr-new-error', 'new');

  container.querySelectorAll('[data-tr-old-unit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.trOldUnit === tr.oldUnit) return;
      switchTransitionCalorieUnit(tr, 'old', btn.dataset.trOldUnit);
      saveAndRefresh();
    });
  });

  container.querySelectorAll('[data-tr-new-unit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.trNewUnit === tr.newUnit) return;
      switchTransitionCalorieUnit(tr, 'new', btn.dataset.trNewUnit);
      saveAndRefresh();
    });
  });

  container.querySelectorAll('[data-tr-days]').forEach((btn) => {
    btn.addEventListener('click', () => {
      tr.days = Number(btn.dataset.trDays);
      saveAndRefresh();
    });
  });

  container.querySelectorAll('[data-tr-check]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const day = Number(cb.dataset.trCheck);
      const next = new Set(tr.checkedDays || []);
      if (cb.checked) next.add(day);
      else next.delete(day);
      tr.checkedDays = [...next].sort((a, b) => a - b);
      updatePet(pet, true);
      cb.closest('tr')?.classList.toggle('row-done', cb.checked);
    });
  });

  container.querySelector('#btn-reset-tr-checks')?.addEventListener('click', () => {
    tr.checkedDays = [];
    saveAndRefresh();
  });

  container.querySelector('#btn-copy-tr')?.addEventListener('click', async () => {
    const text = formatClipboardSchedule(lang, pet, schedule, feeding.mer);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast(t(lang, 'toast_copied'));
  });
}
