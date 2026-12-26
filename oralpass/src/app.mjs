import {
  clearAllSavedState,
  createFreeSubscription,
  loadState,
  recordExamResult,
  recordQuizResult,
  saveState,
  setAnatomyCardState,
  toggleBookmarkInState
} from './services/storage.mjs';
import {
  applyProActivation,
  applyRewardedAdGrant,
  consumeMockExamAttempt,
  isProActive,
  isQuestionsUnlocked,
  mergeSyncedSubscription,
  syncSubscriptionFromStore
} from './services/monetization.mjs';
import { initializeAdMobWithConsent, syncNativeBannerAd } from './services/admob-service.mjs';
import { stopAudioPlaylist } from './services/voice-recorder.mjs';
import { announce, showToast } from './ui/dom.mjs';
import { cleanupActiveOralSession } from './ui/oral-session.mjs';
import { renderOralView, resetOralViewMediaState } from './ui/oral-view.mjs';
import { renderAnatomyView } from './ui/anatomy-view.mjs';
import { renderQuizView } from './ui/quiz-view.mjs';
import { renderReferenceView } from './ui/reference-view.mjs';
import { renderStatsView } from './ui/stats-view.mjs';
import { closeProModal, openProModal } from './ui/pro-modal.mjs';
import { closeLegalModal, openLegalModal } from './ui/legal-modal.mjs';
import { closeGuideModal, initBrandSplash, openGuideModal } from './ui/guide-modal.mjs';

const TABS = ['oral', 'anatomy', 'quiz', 'reference', 'stats'];
let currentTab = 'oral';
let appState = loadState();
let adConsentFinished = false;
let purchaseEpoch = 0;

function updateHeaderAndBanner() {
  const statusPill = document.getElementById('header-status-pill');
  const adBanner = document.getElementById('app-ad-banner');
  const isPro = isProActive(appState);
  const unlocked = isQuestionsUnlocked(appState);

  if (statusPill) {
    statusPill.className = 'status-pill';
    if (isPro) {
      statusPill.classList.add('status-pill--pro');
      statusPill.textContent = 'PRO 무제한';
    } else if (unlocked) {
      statusPill.classList.add('status-pill--ad');
      statusPill.textContent = '오늘 해금됨';
    } else {
      statusPill.textContent = 'PRO 업그레이드';
    }
  }
  if (adBanner) adBanner.hidden = isPro;
  if (adConsentFinished) syncNativeBannerAd(isPro);
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('beta-pro-changed', { detail: { isPro } }));
}

function updateState(nextState) {
  appState = saveState(nextState);
  ctx.state = appState;
  initBrandSplash();
  updateHeaderAndBanner();
  renderCurrentTab();
}

const ctx = {
  state: appState,
  consumeExam() {
    appState = saveState(consumeMockExamAttempt(appState));
    ctx.state = appState;
    updateHeaderAndBanner();
  },
  grantRewardedAd() {
    updateState(applyRewardedAdGrant(appState));
  },
  activatePro(planType, receipt = {}) {
    purchaseEpoch += 1;
    updateState(applyProActivation(appState, planType, receipt));
  },
  toggleBookmark(questionId) {
    appState = saveState(toggleBookmarkInState(appState, questionId));
    ctx.state = appState;
  },
  setAnatomyStatus(cardId, status) {
    appState = saveState(setAnatomyCardState(appState, cardId, status));
    ctx.state = appState;
  },
  saveExamHistory(entry) {
    appState = saveState(recordExamResult(appState, entry));
    ctx.state = appState;
  },
  saveQuizHistory(correctCount, totalCount) {
    appState = saveState(recordQuizResult(appState, correctCount, totalCount));
    ctx.state = appState;
  },
  replaceState(nextState) {
    purchaseEpoch += 1;
    updateState(nextState);
  },
  resetAll() {
    purchaseEpoch += 1;
    appState = clearAllSavedState(appState);
    ctx.state = appState;
    updateHeaderAndBanner();
    renderCurrentTab();
  }
};

function renderCurrentTab() {
  const main = document.getElementById('app-main');
  if (!main) return;

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    const isActive = btn.getAttribute('data-tab') === currentTab;
    btn.setAttribute('aria-selected', String(isActive));
  });
  main.setAttribute('aria-labelledby', `tab-btn-${currentTab}`);

  if (currentTab === 'oral') renderOralView(main, ctx);
  else if (currentTab === 'anatomy') renderAnatomyView(main, ctx);
  else if (currentTab === 'quiz') renderQuizView(main, ctx);
  else if (currentTab === 'reference') renderReferenceView(main, ctx);
  else renderStatsView(main, ctx);
}

function haltAllActiveMedia() {
  cleanupActiveOralSession();
  stopAudioPlaylist();
  resetOralViewMediaState();
}

function switchTab(nextTab) {
  if (!TABS.includes(nextTab) || nextTab === currentTab) return;
  haltAllActiveMedia();
  currentTab = nextTab;
  renderCurrentTab();
  const activeBtn = document.getElementById(`tab-btn-${nextTab}`);
  if (activeBtn) announce(`${activeBtn.textContent} 화면으로 이동했습니다.`);
}

async function refreshStoreEntitlements() {
  const epochBefore = purchaseEpoch;
  const syncRes = await syncSubscriptionFromStore(appState);
  const applied = mergeSyncedSubscription(appState, syncRes, {
    didPurchaseWhileSyncing: purchaseEpoch !== epochBefore
  });
  if (!applied.changed) return;
  appState = saveState(applied.state);
  ctx.state = appState;
  updateHeaderAndBanner();
  if (applied.proStatusChanged && !document.querySelector('.cockpit-card')) {
    renderCurrentTab();
  }
}

function initApp() {
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
    btn.addEventListener('keydown', (e) => {
      const idx = TABS.indexOf(btn.getAttribute('data-tab'));
      if (e.key === 'ArrowRight') {
        const next = TABS[(idx + 1) % TABS.length];
        document.getElementById(`tab-btn-${next}`)?.focus();
        switchTab(next);
      } else if (e.key === 'ArrowLeft') {
        const prev = TABS[(idx - 1 + TABS.length) % TABS.length];
        document.getElementById(`tab-btn-${prev}`)?.focus();
        switchTab(prev);
      }
    });
  });

  document.getElementById('header-status-pill')?.addEventListener('click', () => openProModal(ctx));
  document.getElementById('btn-header-guide')?.addEventListener('click', () => openGuideModal());
  document.getElementById('btn-banner-pro')?.addEventListener('click', () => {
    openProModal(ctx, '구술패스 PRO 이용 시 하단 배너 및 모든 광고가 즉시 제거됩니다.');
  });
  document.querySelectorAll('[data-open-legal]').forEach((btn) => {
    btn.addEventListener('click', () => openLegalModal(btn.getAttribute('data-open-legal')));
  });
  document.getElementById('pro-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'pro-modal') closeProModal();
  });
  document.getElementById('legal-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'legal-modal') closeLegalModal();
  });
  document.getElementById('guide-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'guide-modal') closeGuideModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeGuideModal(); closeLegalModal(); closeProModal(); }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      haltAllActiveMedia();
      if (currentTab === 'oral') renderCurrentTab();
    } else {
      refreshStoreEntitlements().catch(() => {});
    }
  });
  globalThis.addEventListener?.('pagehide', haltAllActiveMedia);

  initBrandSplash();
  updateHeaderAndBanner();
  renderCurrentTab();

  // 스토어 월간구독 갱신 조회 -> 이후 동의 창(UMP/ATT) 완료 -> 배너 노출 순서 보장 (새-2 & 공통-5)
  (async () => {
    await refreshStoreEntitlements();
    if (!isProActive(appState)) {
      await initializeAdMobWithConsent();
    }
    adConsentFinished = true;
    syncNativeBannerAd(isProActive(appState));
  })().catch(() => {});

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  if (typeof window !== 'undefined') {
    window.__BETA_APP_BRIDGE__ = {
      appName: '구술패스',
      getPro: () => isProActive(appState),
      setPro: (nextBool) => {
        closeProModal();
        if (nextBool) {
          ctx.activatePro('season_pass', { nowMs: Date.now() });
          showToast('[테스트 모드] PRO 90일 합격패스 기능이 모두 열렸습니다!');
        } else {
          ctx.replaceState({ ...appState, subscription: createFreeSubscription() });
          showToast('[테스트 모드] 일반 무료 버전 화면으로 전환되었습니다.');
        }
      }
    };
    window.dispatchEvent(new CustomEvent('beta-bridge-ready'));
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initApp);
  else initApp();
}
