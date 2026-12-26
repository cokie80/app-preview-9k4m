const KAKAO_TIP_DISMISS_KEY = 'beta_kakao_tip_dismissed';
const BRIDGE_WAIT_LIMIT_MS = 2000;
const BRIDGE_POLL_INTERVAL_MS = 50;

function safeSessionGet(key) {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSessionSet(key, value) {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Ignore storage access errors in restricted webviews
  }
}

function getBridge() {
  const bridge = globalThis.__BETA_APP_BRIDGE__;
  if (
    bridge &&
    typeof bridge.getPro === 'function' &&
    typeof bridge.setPro === 'function'
  ) {
    return bridge;
  }
  return null;
}

function renderKakaoTip() {
  const container = document.getElementById('beta-kakaotalk-tip');
  if (!container) return;

  const ua = navigator.userAgent || '';
  const isKakao = /KAKAOTALK/i.test(ua);
  const isAndroid = /Android/i.test(ua);

  if (!isKakao || safeSessionGet(KAKAO_TIP_DISMISS_KEY) === '1') {
    container.replaceChildren();
    container.classList.remove('beta-kakao-bar');
    container.hidden = true;
    return;
  }

  container.hidden = false;
  container.classList.add('beta-kakao-bar');

  const msgEl = document.createElement('p');
  msgEl.className = 'beta-kakao-msg';
  msgEl.textContent = isAndroid
    ? '카톡 브라우저에서는 일부 기능이 제한될 수 있습니다.'
    : '우측 하단 공유 → Safari로 열면 홈화면 추가·음성녹음이 원활합니다';

  const actionsEl = document.createElement('div');
  actionsEl.className = 'beta-kakao-actions';

  if (isAndroid) {
    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'beta-kakao-open-btn';
    openBtn.textContent = '외부 브라우저로 열기';
    openBtn.addEventListener('click', () => {
      window.location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(window.location.href)}`;
    });
    actionsEl.appendChild(openBtn);
  }

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'beta-kakao-close-btn';
  closeBtn.setAttribute('aria-label', '안내 닫기');
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', () => {
    safeSessionSet(KAKAO_TIP_DISMISS_KEY, '1');
    container.replaceChildren();
    container.classList.remove('beta-kakao-bar');
    container.hidden = true;
  });

  actionsEl.appendChild(closeBtn);
  container.replaceChildren(msgEl, actionsEl);
}

function updateToggleButton(button, isPro, isReady) {
  if (!button) return;

  const active = Boolean(isPro);
  button.disabled = !isReady;
  button.classList.toggle('is-pro', active);
  button.setAttribute('aria-pressed', active ? 'true' : 'false');

  const labelEl = button.querySelector('.beta-pro-label');
  if (labelEl) {
    labelEl.textContent = active ? 'PRO 체험 ON (무료로 전환)' : '무료 모드 · PRO 켜기';
  }
}

function renderRibbon() {
  const ribbon = document.getElementById('beta-test-ribbon');
  if (!ribbon) return null;

  ribbon.classList.add('beta-ribbon');
  ribbon.setAttribute('role', 'region');
  ribbon.setAttribute('aria-label', '사전 체험 컨트롤 바');

  const backLink = document.createElement('a');
  backLink.className = 'beta-back-link';
  backLink.href = '../';
  backLink.textContent = '← 전체 앱 목록';

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'beta-pro-toggle';
  toggleBtn.setAttribute('aria-pressed', 'false');

  const dotEl = document.createElement('span');
  dotEl.className = 'beta-pro-dot';
  dotEl.setAttribute('aria-hidden', 'true');

  const labelEl = document.createElement('span');
  labelEl.className = 'beta-pro-label';
  labelEl.textContent = '무료 모드 · PRO 켜기';

  toggleBtn.append(dotEl, labelEl);
  ribbon.replaceChildren(backLink, toggleBtn);

  return toggleBtn;
}

function initBetaBar() {
  renderKakaoTip();
  const toggleBtn = renderRibbon();
  if (!toggleBtn) return;

  const syncFromBridge = () => {
    const bridge = getBridge();
    if (!bridge) {
      updateToggleButton(toggleBtn, false, false);
      return false;
    }
    updateToggleButton(toggleBtn, Boolean(bridge.getPro()), true);
    return true;
  };

  toggleBtn.addEventListener('click', () => {
    const bridge = getBridge();
    if (!bridge) return;
    const next = !Boolean(bridge.getPro());
    bridge.setPro(next);
    updateToggleButton(toggleBtn, Boolean(bridge.getPro()), true);
  });

  const handleExternalChange = () => {
    syncFromBridge();
  };

  window.addEventListener('beta-bridge-ready', handleExternalChange);
  document.addEventListener('beta-bridge-ready', handleExternalChange);
  window.addEventListener('beta-pro-changed', handleExternalChange);
  document.addEventListener('beta-pro-changed', handleExternalChange);

  if (!syncFromBridge()) {
    const startedAt = Date.now();
    const timerId = window.setInterval(() => {
      if (syncFromBridge() || Date.now() - startedAt >= BRIDGE_WAIT_LIMIT_MS) {
        window.clearInterval(timerId);
        if (!getBridge()) {
          // Keep clickable state false only while bridge is missing; re-enables on beta-bridge-ready
          updateToggleButton(toggleBtn, false, false);
        }
      }
    }, BRIDGE_POLL_INTERVAL_MS);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initBetaBar, { once: true });
} else {
  initBetaBar();
}
