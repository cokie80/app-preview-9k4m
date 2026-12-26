import { PLATFORM_PRESETS, formatKRW } from './core/calculator.mjs';
import { loadState, saveState, parseBackupJson } from './services/storage.mjs';
import { initMonetization, triggerNativeBanner } from './services/monetization.mjs';
import { showToast, closeModal } from './ui/dom.mjs';
import { initBrandSplash } from './ui/guide-modal.mjs';
import { togglePackagingItem } from './ui/modals.mjs';
import { dispatchAction } from './ui/actions.mjs';
import {
  getStoreNetMargin,
  renderIndustryDiagnosisHtml,
  renderCalculatorResultsHtml,
  renderCalculatorTab
} from './ui/tab-calculator.mjs';
import { renderMenuListHtml, renderMenusTab } from './ui/tab-menus.mjs';
import { renderBepResultsHtml, renderTaxResultsHtml, renderBepTaxTab } from './ui/tab-bep-tax.mjs';
import { renderSettingsTab } from './ui/tab-settings.mjs';
import { renderProTab } from './ui/tab-pro.mjs';

let state = loadState();
let activeTab = 'calculator';
let monetizationReady = false;
const simState = { costDeltaPct: 0, deliveryDelta: 0 };

function renderApp() {
  const main = document.getElementById('tab-panel-host');
  if (!main) return;

  document.querySelectorAll('[data-tab-target]').forEach((btn) => {
    const selected = btn.dataset.tabTarget === activeTab;
    btn.setAttribute('aria-selected', String(selected));
    btn.classList.toggle('is-active', selected);
  });

  if (activeTab === 'calculator') main.innerHTML = renderCalculatorTab(state);
  else if (activeTab === 'menus') main.innerHTML = renderMenusTab(state, simState);
  else if (activeTab === 'beptax') main.innerHTML = renderBepTaxTab(state);
  else if (activeTab === 'settings') main.innerHTML = renderSettingsTab(state);
  else main.innerHTML = renderProTab(state);

  if (monetizationReady) {
    triggerNativeBanner(!state.monetization?.isPro);
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('beta-pro-changed', { detail: { isPro: Boolean(state.monetization?.isPro) } }));
}

function handleDraftInput(field, rawValue) {
  const val = Math.max(0, Number(rawValue) || 0);
  state.draft[field] = val;
  if (field === 'targetAmount') state.draft.syncTargetWithStore = false;
  if (state.draft.syncTargetWithStore && ['storePrice', 'foodCost', 'packCost'].includes(field)) {
    state.draft.targetAmount = getStoreNetMargin(state.draft);
  }
  saveState(state);

  const numEl = document.querySelector(`[data-draft-field="${field}"]`);
  const sldEl = document.querySelector(`[data-draft-slider="${field}"]`);
  if (numEl && document.activeElement !== numEl) numEl.value = val;
  if (sldEl && document.activeElement !== sldEl) sldEl.value = val;

  if (state.draft.syncTargetWithStore) {
    const tNum = document.querySelector('[data-draft-field="targetAmount"]');
    const tSld = document.querySelector('[data-draft-slider="targetAmount"]');
    if (tNum) tNum.value = state.draft.targetAmount;
    if (tSld) tSld.value = state.draft.targetAmount;
  }
  const hint = document.getElementById('store-margin-hint');
  if (hint) hint.textContent = formatKRW(getStoreNetMargin(state.draft));
  const diag = document.getElementById('industry-diag-region');
  if (diag) diag.innerHTML = renderIndustryDiagnosisHtml(state.draft);
  const results = document.getElementById('calc-results-region');
  if (results) results.innerHTML = renderCalculatorResultsHtml(state);
}

function handleBepTaxUpdate(field, rawValue) {
  let val = Number(rawValue) || 0;
  if (field === 'operatingDays') val = Math.max(1, Math.min(31, Math.round(val)));
  else if (field === 'exemptRatioPct') val = Math.max(0, Math.min(100, val));
  else if (field !== 'manualUnitProfit') val = Math.max(0, val);

  state.bepTax[field] = val;
  saveState(state);

  const lbl = document.getElementById('tax-exempt-label');
  if (lbl && field === 'exemptRatioPct') lbl.textContent = `${val}%`;
  const bepEl = document.getElementById('bep-results-region');
  if (bepEl) bepEl.innerHTML = renderBepResultsHtml(state);
  const taxEl = document.getElementById('tax-results-region');
  if (taxEl) taxEl.innerHTML = renderTaxResultsHtml(state);
}

function bindEvents() {
  const ctx = {
    getState: () => state,
    setState: (next) => { state = next; },
    setActiveTab: (tab) => { activeTab = tab; },
    simState,
    render: renderApp
  };

  document.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('[data-tab-target]');
    if (tabBtn) {
      activeTab = tabBtn.dataset.tabTarget;
      return renderApp();
    }
    const actionEl = e.target.closest('[data-action]');
    if (actionEl) return dispatchAction(actionEl, ctx);
    if (e.target.id === 'app-modal') closeModal();
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.draftField) handleDraftInput(t.dataset.draftField, t.value);
    else if (t.dataset.draftSlider) handleDraftInput(t.dataset.draftSlider, t.value);
    else if (t.dataset.draftText === 'menuName') {
      state.draft.menuName = t.value;
      saveState(state);
    } else if (t.dataset.beptaxField) handleBepTaxUpdate(t.dataset.beptaxField, t.value);
    else if (t.dataset.beptaxSlider) handleBepTaxUpdate(t.dataset.beptaxSlider, t.value);
    else if (t.dataset.simSlider) {
      simState[t.dataset.simSlider] = Number(t.value) || 0;
      const cLbl = document.getElementById('sim-cost-pct-label');
      const dLbl = document.getElementById('sim-delivery-won-label');
      if (cLbl) cLbl.textContent = `${simState.costDeltaPct >= 0 ? '+' : ''}${simState.costDeltaPct}%`;
      if (dLbl) dLbl.textContent = `${simState.deliveryDelta >= 0 ? '+' : ''}${formatKRW(simState.deliveryDelta)}`;
      const list = document.getElementById('menu-list-region');
      if (list) list.innerHTML = renderMenuListHtml(state, simState);
    } else if (t.dataset.platformRate) {
      const [pid, key] = t.dataset.platformRate.split(':');
      if (state.settings.platforms[pid]) {
        state.settings.platforms[pid][key] = Math.max(0, Number(t.value) || 0);
        state.settings.platforms[pid].custom = true;
        saveState(state);
      }
    }
  });

  document.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.hasAttribute('data-draft-industry')) {
      state.draft.industryId = t.value;
      saveState(state);
      const diag = document.getElementById('industry-diag-region');
      if (diag) diag.innerHTML = renderIndustryDiagnosisHtml(state.draft);
    } else if (t.dataset.pkgCheck) {
      togglePackagingItem(t.dataset.pkgCheck, t.checked);
    } else if (t.dataset.beptaxSelect) {
      state.bepTax[t.dataset.beptaxSelect] = t.value;
      saveState(state);
      const taxEl = document.getElementById('tax-results-region');
      if (taxEl) taxEl.innerHTML = renderTaxResultsHtml(state);
    } else if (t.dataset.platformTier) {
      const pid = t.dataset.platformTier;
      const preset = PLATFORM_PRESETS[pid]?.[t.value];
      if (preset) {
        state.settings.platforms[pid] = { tierId: preset.id, custom: false, ...preset };
        saveState(state);
        renderApp();
        showToast('요금제 구간이 변경되었습니다.');
      }
    } else if (t.id === 'import-json-input' && t.files?.[0]) {
      try {
        state = parseBackupJson(await t.files[0].text(), state);
        saveState(state);
        renderApp();
        showToast('백업 데이터를 성공적으로 복원했습니다.');
      } catch (err) {
        showToast(err.message || '백업 파일을 읽을 수 없습니다.');
      }
      t.value = '';
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', async () => {
    initBrandSplash();
    bindEvents();
    renderApp();
    const prevPro = Boolean(state.monetization?.isPro);
    const syncRes = await initMonetization(state);
    monetizationReady = true;
    if (syncRes.synced && Boolean(state.monetization?.isPro) !== prevPro) {
      saveState(state);
      renderApp();
    } else {
      if (syncRes.synced) saveState(state);
      await triggerNativeBanner(!state.monetization?.isPro);
    }
    document.addEventListener('visibilitychange', async () => {
      if (document.visibilityState === 'visible') {
        const wasPro = Boolean(state.monetization?.isPro);
        const res = await initMonetization(state);
        if (res.synced) {
          saveState(state);
          if (Boolean(state.monetization?.isPro) !== wasPro) renderApp();
          else await triggerNativeBanner(!state.monetization?.isPro);
        }
      }
    });
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

if (typeof window !== 'undefined') {
  window.__BETA_APP_BRIDGE__ = {
    appName: '남는배달',
    getPro: () => Boolean(state.monetization?.isPro),
    setPro: (nextBool) => {
      state.monetization.isPro = Boolean(nextBool);
      saveState(state);
      closeModal();
      renderApp();
      showToast(nextBool ? '[테스트 모드] PRO 유료 기능이 모두 열렸습니다!' : '[테스트 모드] 일반 무료 버전 화면으로 전환되었습니다.');
    }
  };
  window.dispatchEvent(new CustomEvent('beta-bridge-ready'));
}

