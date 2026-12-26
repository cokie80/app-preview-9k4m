import { t } from './i18n/messages.mjs';
import {
  canAddPet,
  canWatchRewardAdForSlot,
  initAdMobWithConsent,
  initRevenueCat,
  restoreProPurchases,
  syncNativeBannerAd,
  triggerProPurchase,
  triggerRewardedAd
} from './services/monetization.mjs';
import {
  createDefaultPet,
  ensureTodayLogs,
  loadState,
  resetState,
  saveState
} from './services/storage.mjs';
import {
  addSafetyFoodAsTreat,
  openBcsFlow,
  openFoodDbForProfile,
  openFoodDbForTransition
} from './ui/app-actions.mjs';
import { esc } from './ui/dom.mjs';
import { applySplashLanguage, initBrandSplash } from './ui/guide-modal.mjs';
import { speciesIconSvg } from './ui/icons.mjs';
import { createModalController } from './ui/modals.mjs';
import { renderFeedingTab } from './ui/tab-feeding.mjs';
import { renderFoodSafetyTab } from './ui/tab-food-safety.mjs';
import { renderFreshnessTab } from './ui/tab-freshness.mjs';
import { renderTransitionTab } from './ui/tab-transition.mjs';
import { renderWeightProTab } from './ui/tab-weight-pro.mjs';

let state = loadState();
let activeTab = 'feeding';
let toastTimer = null;
let nativeBridgesReady = false;

const mainEl = document.getElementById('app-main');
const petStripEl = document.getElementById('pet-strip');
const adBannerEl = document.getElementById('ad-banner');
const toastEl = document.getElementById('toast');
const modals = createModalController(document.getElementById('modal-root'));

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 3000);
}

function saveAndRefresh() {
  saveState(state);
  renderAll();
}

function updatePet(updatedPet, persist = true) {
  const idx = state.pets.findIndex((p) => p.id === updatedPet.id);
  if (idx >= 0) state.pets[idx] = updatedPet;
  if (persist) saveState(state);
}

async function handleProPurchase() {
  const res = await triggerProPurchase();
  if (res.success && res.isPro) {
    state.pro.isPro = true;
    saveAndRefresh();
    showToast(t(state.lang, 'pro_active_status'));
    return;
  }
  const msgKey = res.reason === 'store_unavailable' ? 'toast_store_unavailable' : 'toast_purchase_failed';
  showToast(t(state.lang, msgKey));
}

async function handleRestorePurchases() {
  const res = await restoreProPurchases();
  if (res.reason === 'store_unavailable') {
    showToast(t(state.lang, 'toast_store_unavailable'));
    return;
  }
  state.pro.isPro = Boolean(res.isPro);
  saveAndRefresh();
  showToast(t(state.lang, res.isPro ? 'toast_restore_success' : 'toast_restore_empty'));
}

function openProFlow() {
  modals.openProModal(state.lang, {
    onSubscribe: handleProPurchase,
    onRestore: handleRestorePurchases,
    onOpenLegal: (docType) => modals.openLegalModal(state.lang, docType)
  });
}

async function openRewardAdFlow() {
  const res = await triggerRewardedAd();
  if (res.success) {
    state.pro.extraSlotsUnlocked = Math.max(1, state.pro.extraSlotsUnlocked || 0);
    saveAndRefresh();
    showToast(t(state.lang, 'modal_reward_done'));
    return;
  }
  showToast(t(state.lang, 'toast_reward_unavailable'));
}

function openAddPetFlow() {
  if (!canAddPet(state)) {
    showToast(t(state.lang, 'toast_limit_reached'));
    openProFlow();
    return;
  }
  modals.openAddPetModal(state.lang, ({ name, species, weightKg }) => {
    const pet = createDefaultPet({ name, species, weightKg });
    state.pets.push(pet);
    state.activePetId = pet.id;
    saveAndRefresh();
    showToast(t(state.lang, 'toast_saved'));
  });
}

function renderHeaderAndNav() {
  const { lang } = state;
  document.documentElement.lang = lang;
  document.getElementById('header-title').textContent = t(lang, 'app_title');
  document.getElementById('header-pro-badge').hidden = !state.pro.isPro;
  applySplashLanguage(lang);

  document.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang));
  });

  petStripEl.innerHTML = `
    ${state.pets.map((p) => `
      <button type="button" class="pet-chip" data-pet-id="${esc(p.id)}" aria-pressed="${p.id === state.activePetId}">
        ${speciesIconSvg(p.species)}
        <span>${esc(p.name)}</span>
      </button>
    `).join('')}
    <button type="button" class="pet-chip pet-chip-add" id="btn-chip-add-pet">
      ${esc(t(lang, 'add_pet_chip'))}
    </button>
  `;

  petStripEl.querySelectorAll('[data-pet-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ensureTodayLogs(state);
      state.activePetId = btn.dataset.petId;
      saveAndRefresh();
    });
  });

  petStripEl.querySelector('#btn-chip-add-pet')?.addEventListener('click', openAddPetFlow);

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    const tab = btn.dataset.tab;
    btn.setAttribute('aria-selected', String(tab === activeTab));
    const labelEl = btn.querySelector('.tab-label');
    if (labelEl) labelEl.textContent = t(lang, `tab_${tab}`);
  });

  adBannerEl.hidden = Boolean(state.pro.isPro);
  document.getElementById('ad-banner-text').textContent = t(lang, 'ad_banner_text');
  document.getElementById('btn-ad-remove').textContent = t(lang, 'ad_banner_remove');
  if (nativeBridgesReady) {
    syncNativeBannerAd(state.pro.isPro);
  }
}

function renderActiveTab() {
  const actionCtx = { state, modals, saveAndRefresh, showToast };
  const ctx = {
    state,
    updatePet,
    saveAndRefresh,
    showToast,
    onOpenAddPet: openAddPetFlow,
    onStartRewardAd: openRewardAdFlow,
    onOpenPro: openProFlow,
    onRestorePurchases: handleRestorePurchases,
    onOpenLegal: (docType) => modals.openLegalModal(state.lang, docType),
    onOpenFoodDb: () => openFoodDbForProfile(actionCtx),
    onOpenFoodDbForTransition: (slot) => openFoodDbForTransition(actionCtx, slot),
    onOpenBcs: () => openBcsFlow(actionCtx),
    onAddSafetyTreat: (food) => addSafetyFoodAsTreat(actionCtx, food),
    onImportState: (nextState) => {
      state = nextState;
      saveAndRefresh();
    },
    onRequestReset: () => {
      modals.openResetConfirmModal(state.lang, () => {
        state = resetState(state.lang, undefined, state.pro);
        renderAll();
        showToast(t(state.lang, 'toast_reset_done'));
      });
    }
  };

  if (activeTab === 'feeding') renderFeedingTab(mainEl, ctx);
  else if (activeTab === 'safety') renderFoodSafetyTab(mainEl, ctx);
  else if (activeTab === 'transition') renderTransitionTab(mainEl, ctx);
  else if (activeTab === 'freshness') renderFreshnessTab(mainEl, ctx);
  else renderWeightProTab(mainEl, ctx);
}

function renderAll() {
  ensureTodayLogs(state);
  renderHeaderAndNav();
  renderActiveTab();
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('beta-pro-changed', { detail: { isPro: Boolean(state.pro?.isPro) } }));
}

document.querySelectorAll('[data-lang]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.lang = btn.dataset.lang;
    saveAndRefresh();
  });
});

document.querySelectorAll('[data-tab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    ensureTodayLogs(state);
    activeTab = btn.dataset.tab;
    renderAll();
  });
});

document.getElementById('btn-ad-remove')?.addEventListener('click', openProFlow);
document.getElementById('btn-header-guide')?.addEventListener('click', () => modals.openGuideModal(state.lang));

initBrandSplash(state.lang, () => modals.openGuideModal(state.lang));

document.addEventListener('visibilitychange', async () => {
  if (!document.hidden) {
    let changed = ensureTodayLogs(state);
    const rc = await initRevenueCat();
    if (rc.configured && typeof rc.isPro === 'boolean' && rc.isPro !== state.pro.isPro) {
      state.pro.isPro = rc.isPro;
      saveState(state);
      changed = true;
    }
    if (changed) renderAll();
  }
});

window.addEventListener('focus', () => {
  if (ensureTodayLogs(state)) renderAll();
});

renderAll();

(async function bootstrapNativeBridges() {
  const rc = await initRevenueCat();
  if (rc.configured && typeof rc.isPro === 'boolean' && rc.isPro !== state.pro.isPro) {
    state.pro.isPro = rc.isPro;
    saveState(state);
  }
  if (!state.pro.isPro) {
    await initAdMobWithConsent();
  }
  nativeBridgesReady = true;
  renderHeaderAndNav();
})();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

if (typeof window !== 'undefined') {
  window.__BETA_APP_BRIDGE__ = {
    appName: '그램펫',
    getPro: () => Boolean(state.pro?.isPro),
    setPro: (nextBool) => {
      state.pro.isPro = Boolean(nextBool);
      saveAndRefresh();
      modals.close?.();
      showToast(nextBool ? '[테스트 모드] PRO 유료 기능이 모두 열렸습니다!' : '[테스트 모드] 일반 무료 버전 화면으로 전환되었습니다.');
    }
  };
  window.dispatchEvent(new CustomEvent('beta-bridge-ready'));
}

