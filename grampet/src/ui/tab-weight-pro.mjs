import { getBcsCategory } from '../core/bcs-guide.mjs';
import { kgToLb, lbToKg, roundTo } from '../core/pet-nutrition.mjs';
import { t } from '../i18n/messages.mjs';
import { exportAndShareBackup } from '../services/backup-share.mjs';
import { canWatchRewardAdForSlot, getAllowedPetLimit } from '../services/monetization.mjs';
import { getTodayStr, parseImportedState, upsertPetWeightRecord } from '../services/storage.mjs';
import { esc } from './dom.mjs';
import { clinicScaleIconSvg } from './icons.mjs';
import { renderProCompareTable } from './modals.mjs';

function buildTeaserChartSvg() {
  return `
    <svg class="chart-lock-svg-blur" viewBox="0 0 360 130" width="100%" aria-hidden="true">
      <line x1="28" y1="20" x2="28" y2="110" stroke="#E7E2DA" />
      <line x1="28" y1="110" x2="332" y2="110" stroke="#E7E2DA" />
      <line x1="28" y1="82" x2="332" y2="82" stroke="#C85A32" stroke-dasharray="4 3" />
      <polyline fill="none" stroke="#2E6F40" stroke-width="3" points="42,38 112,52 184,48 256,66 320,76" />
      <circle cx="42" cy="38" r="4" fill="#2E6F40" />
      <circle cx="112" cy="52" r="4" fill="#2E6F40" />
      <circle cx="184" cy="48" r="4" fill="#2E6F40" />
      <circle cx="256" cy="66" r="4" fill="#2E6F40" />
      <circle cx="320" cy="76" r="4" fill="#2E6F40" />
    </svg>
  `;
}

function buildWeightSvg(history, unit, targetKg) {
  const sorted = [...history].sort((a, b) => a.date.localeCompare(b.date));
  const vals = sorted.map((p) => (unit === 'lb' ? kgToLb(p.weightKg) : p.weightKg));
  const targetVal = targetKg > 0 ? (unit === 'lb' ? kgToLb(targetKg) : targetKg) : null;
  const allVals = targetVal ? [...vals, targetVal] : vals;
  const minV = Math.min(...allVals) * 0.96;
  const maxV = Math.max(...allVals) * 1.04 || 1;
  const span = Math.max(0.2, maxV - minV);

  const w = 360;
  const h = 150;
  const padX = 36;
  const padY = 18;
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;

  const toX = (idx) => (sorted.length === 1 ? padX + innerW / 2 : padX + (idx / (sorted.length - 1)) * innerW);
  const toY = (v) => padY + ((maxV - v) / span) * innerH;
  const points = vals.map((v, i) => `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join(' ');

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Weight trend chart">
      <line x1="${padX}" y1="${padY}" x2="${padX}" y2="${h - padY}" stroke="#E7E2DA" />
      <line x1="${padX}" y1="${h - padY}" x2="${w - padX}" y2="${h - padY}" stroke="#E7E2DA" />
      <text x="4" y="${padY + 4}" font-size="10" fill="#78716C">${roundTo(maxV, 1)}</text>
      <text x="4" y="${h - padY}" font-size="10" fill="#78716C">${roundTo(minV, 1)}</text>
      ${targetVal ? `<line x1="${padX}" y1="${toY(targetVal).toFixed(1)}" x2="${w - padX}" y2="${toY(targetVal).toFixed(1)}" stroke="#C85A32" stroke-dasharray="4 3" />` : ''}
      <polyline fill="none" stroke="#2E6F40" stroke-width="2.5" points="${points}" />
      ${vals.map((v, i) => `
        <circle cx="${toX(i).toFixed(1)}" cy="${toY(v).toFixed(1)}" r="4" fill="#2E6F40" />
        <text x="${toX(i).toFixed(1)}" y="${(toY(v) - 8).toFixed(1)}" text-anchor="middle" font-size="10" fill="#1F1D1A">${roundTo(v, 1)}</text>
      `).join('')}
    </svg>
  `;
}

export function renderWeightProTab(container, ctx) {
  const {
    state, saveAndRefresh, showToast, onOpenAddPet, onStartRewardAd,
    onOpenPro, onRestorePurchases, onOpenLegal, onImportState, onRequestReset, onOpenBcs
  } = ctx;
  const { lang } = state;
  const pet = state.pets.find((p) => p.id === state.activePetId) || state.pets[0];
  const today = getTodayStr();
  const unit = pet.weightUnit || 'kg';
  const currentVal = roundTo(unit === 'lb' ? kgToLb(pet.weightKg) : pet.weightKg, 1);
  const history = [...(pet.weightHistory || [])].sort((a, b) => b.date.localeCompare(a.date));
  const limit = getAllowedPetLimit(state);
  const limitLabel = limit === Infinity ? '∞' : limit;

  container.innerHTML = `
    <section class="card">
      <div class="card-title">
        <span>${esc(t(lang, 'card_weight_tracker'))}</span>
        <span class="input-row">
          <button type="button" class="btn btn-sm btn-clinic" id="btn-weight-bcs">
            ${clinicScaleIconSvg()}
            <span>${esc(t(lang, 'btn_bcs_guide'))}</span>
          </button>
          ${state.pro.isPro ? `<span class="brand-badge">${esc(t(lang, 'pro_badge'))}</span>` : ''}
        </span>
      </div>
      ${pet.bcsScore ? `<div class="bcs-status-pill">${esc(t(lang, 'bcs_badge_label', { score: pet.bcsScore, cat: t(lang, `bcs_cat_${getBcsCategory(pet.bcsScore)}`) }))}</div>` : ''}
      <form id="weight-log-form" class="grid-2">
        <div class="field">
          <label class="field-label" for="w-date">${esc(t(lang, 'label_record_date'))}</label>
          <input class="input num" id="w-date" type="date" max="${today}" value="${today}" required />
        </div>
        <div class="field">
          <label class="field-label" for="w-val">${esc(t(lang, 'label_weight'))} (${unit})</label>
          <div class="input-row">
            <input class="input num" id="w-val" type="number" step="0.1" min="0.3" max="150" value="${currentVal}" required />
            <button type="submit" class="btn btn-primary">${esc(t(lang, 'btn_add_weight'))}</button>
          </div>
        </div>
      </form>

      <div class="chart-box" style="margin-top:12px">
        ${!state.pro.isPro ? `
          <div class="chart-lock-wrap">
            ${buildTeaserChartSvg()}
            <div class="chart-lock-overlay">
              <span class="pro-daily-pill">${esc(t(lang, 'pro_daily_cost_pill'))}</span>
              <strong>${esc(t(lang, 'pro_chart_preview_title', { name: pet.name }))}</strong>
              <p class="muted" style="margin:0">${esc(t(lang, 'pro_chart_lock'))}</p>
              <button type="button" class="btn btn-primary btn-sm" id="btn-chart-pro">${esc(t(lang, 'btn_subscribe_pro'))}</button>
            </div>
          </div>
        ` : history.length < 2 ? `
          <p class="muted">${esc(t(lang, 'empty_weights'))}</p>
        ` : buildWeightSvg(history, unit, pet.lifeStage === 'weight_loss' ? pet.targetWeightKg : 0)}
      </div>

      ${history.length > 0 ? `
        <ul class="log-list">
          ${history.slice(0, 6).map((row) => `
            <li class="log-item">
              <span class="num">${esc(row.date)}</span>
              <strong class="num">${roundTo(unit === 'lb' ? kgToLb(row.weightKg) : row.weightKg, 1)} ${unit}</strong>
            </li>
          `).join('')}
        </ul>
      ` : ''}
    </section>

    <section class="card">
      <h2 class="card-title">
        <span>${esc(t(lang, 'card_pets_manage'))}</span>
        <button type="button" class="btn btn-primary btn-sm" id="btn-tab-add-pet">${esc(t(lang, 'add_pet_chip'))}</button>
      </h2>
      <ul class="log-list" style="margin-top:0">
        ${state.pets.map((p) => {
          const active = p.id === pet.id;
          return `
            <li class="log-item">
              <span><strong>${esc(p.name)}</strong> · <span class="num">${roundTo(p.weightKg, 1)} kg</span></span>
              <span class="input-row">
                <button type="button" class="btn btn-sm ${active ? 'btn-primary' : ''}" data-switch-pet="${esc(p.id)}">
                  ${esc(t(lang, active ? 'btn_active' : 'btn_switch'))}
                </button>
                ${state.pets.length > 1 ? `<button type="button" class="btn btn-sm btn-danger" data-del-pet="${esc(p.id)}">${esc(t(lang, 'btn_remove_pet'))}</button>` : ''}
              </span>
            </li>
          `;
        }).join('')}
      </ul>
    </section>

    <section class="card pro-plan-card ${state.pro.isPro ? 'is-pro-active' : ''}">
      <div class="card-title" style="margin-bottom:8px">
        <span>${esc(t(lang, 'card_pro_plan'))}</span>
        ${!state.pro.isPro ? `<span class="pro-daily-pill">${esc(t(lang, 'pro_daily_cost_pill'))}</span>` : ''}
      </div>
      <div class="pro-value-callout">
        <strong>${esc(t(lang, 'pro_price_label'))}</strong>
        <p>${esc(t(lang, 'pro_value_hook'))}</p>
      </div>
      <div class="alert ${state.pro.isPro ? 'alert-ok' : 'alert-warn'}" style="margin-top:10px">
        ${esc(state.pro.isPro
          ? t(lang, 'pro_active_status')
          : t(lang, 'pro_free_status', { used: state.pets.length, limit: limitLabel }))}
      </div>
      ${!state.pro.isPro ? renderProCompareTable(lang) : ''}
      <div class="input-row" style="margin-top:12px">
        ${state.pro.isPro ? `
          <button type="button" class="btn" id="btn-manage-sub">${esc(t(lang, 'btn_manage_subscription'))}</button>
        ` : `
          <button type="button" class="btn btn-primary btn-pro-full" id="btn-open-pro">${esc(t(lang, 'modal_pro_activate'))}</button>
          ${canWatchRewardAdForSlot(state) ? `<button type="button" class="btn btn-warm" id="btn-reward-slot" style="flex:1">${esc(t(lang, 'btn_watch_reward_ad'))}</button>` : ''}
        `}
        <button type="button" class="btn" id="btn-restore-pro">${esc(t(lang, 'btn_restore_purchases'))}</button>
      </div>
      <p class="muted" style="margin:10px 0 0;font-size:0.78rem;line-height:1.45">${esc(t(lang, 'pro_auto_renew_notice'))}</p>
      <div class="legal-links-row">
        <button type="button" class="btn btn-sm" id="btn-open-privacy">${esc(t(lang, 'btn_privacy_policy'))}</button>
        <button type="button" class="btn btn-sm" id="btn-open-terms">${esc(t(lang, 'btn_terms_of_use'))}</button>
      </div>
    </section>

    <section class="card">
      <h2 class="card-title">${esc(t(lang, 'card_backup'))}</h2>
      <div class="input-row">
        <button type="button" class="btn" id="btn-export-json">${esc(t(lang, 'btn_export_json'))}</button>
        <label class="btn" for="import-json-input">${esc(t(lang, 'btn_import_json'))}</label>
        <input class="sr-only" id="import-json-input" type="file" accept=".json,application/json" />
        <button type="button" class="btn btn-danger" id="btn-reset-all">${esc(t(lang, 'btn_reset_all'))}</button>
      </div>
    </section>
  `;

  container.querySelector('#weight-log-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const date = container.querySelector('#w-date').value;
    const rawVal = Number(container.querySelector('#w-val').value);
    if (!date || !Number.isFinite(rawVal) || rawVal <= 0) return;
    const weightKg = unit === 'lb' ? lbToKg(rawVal) : rawVal;
    upsertPetWeightRecord(pet, { date, weightKg }, today);
    saveAndRefresh();
    showToast(t(lang, 'toast_saved'));
  });

  container.querySelector('#btn-weight-bcs')?.addEventListener('click', onOpenBcs);
  container.querySelector('#btn-chart-pro')?.addEventListener('click', onOpenPro);
  container.querySelector('#btn-open-pro')?.addEventListener('click', onOpenPro);
  container.querySelector('#btn-restore-pro')?.addEventListener('click', onRestorePurchases);
  container.querySelector('#btn-manage-sub')?.addEventListener('click', () => showToast(t(lang, 'toast_manage_sub_hint')));
  container.querySelector('#btn-reward-slot')?.addEventListener('click', onStartRewardAd);
  container.querySelector('#btn-tab-add-pet')?.addEventListener('click', onOpenAddPet);
  container.querySelector('#btn-open-privacy')?.addEventListener('click', () => onOpenLegal?.('privacy'));
  container.querySelector('#btn-open-terms')?.addEventListener('click', () => onOpenLegal?.('terms'));

  container.querySelectorAll('[data-switch-pet]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activePetId = btn.dataset.switchPet;
      saveAndRefresh();
    });
  });

  container.querySelectorAll('[data-del-pet]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.pets.length <= 1) return;
      state.pets = state.pets.filter((p) => p.id !== btn.dataset.delPet);
      if (state.activePetId === btn.dataset.delPet) state.activePetId = state.pets[0].id;
      saveAndRefresh();
    });
  });

  container.querySelector('#btn-export-json')?.addEventListener('click', async () => {
    await exportAndShareBackup(state, today);
  });

  container.querySelector('#import-json-input')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const next = parseImportedState(await file.text(), state.pro);
      onImportState(next);
      showToast(t(lang, 'toast_imported'));
    } catch {
      showToast(t(lang, 'toast_import_error'));
    }
  });

  container.querySelector('#btn-reset-all')?.addEventListener('click', onRequestReset);
}
