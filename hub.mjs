const KAKAO_BANNER_DISMISS_KEY = 'beta_hub_kakao_banner_dismissed';
const COPY_SUCCESS_MESSAGE = '주소가 복사되었습니다! 카카오톡 대화창에 붙여넣어 보내세요.';
const COPY_FAIL_MESSAGE = '주소 복사에 실패했습니다. 브라우저 주소창의 주소를 직접 복사해 주세요.';

let toastTimerId = null;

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
    // Ignore storage restriction errors in private/in-app browsers
  }
}

function detectEnv() {
  const ua = navigator.userAgent || '';
  return {
    isKakao: /KAKAOTALK/i.test(ua),
    isAndroid: /Android/i.test(ua),
    isIOS: /iPhone|iPad|iPod/i.test(ua),
  };
}

function showToast(message) {
  const toast = document.getElementById('hub-toast');
  if (!toast) return;

  toast.textContent = message;
  toast.hidden = false;

  if (toastTimerId !== null) {
    window.clearTimeout(toastTimerId);
  }

  toastTimerId = window.setTimeout(() => {
    toast.hidden = true;
    toastTimerId = null;
  }, 2800);
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to textarea fallback
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';

  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }

  document.body.removeChild(textarea);
  return copied;
}

async function handleCopyUrl(url) {
  const ok = await copyTextToClipboard(url);
  showToast(ok ? COPY_SUCCESS_MESSAGE : COPY_FAIL_MESSAGE);
}

async function handleShareOrCopy({ path, title, text }) {
  const absoluteUrl = new URL(path || './', window.location.href).href;

  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: title || document.title,
        text: text || title || '',
        url: absoluteUrl,
      });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return;
      }
      // If Web Share fails for another reason, fall back to clipboard copy
    }
  }

  await handleCopyUrl(absoluteUrl);
}

function initKakaoBanner(env) {
  const banner = document.getElementById('kakao-inapp-banner');
  const bannerText = document.getElementById('kakao-banner-text');
  const btnExternal = document.getElementById('btn-kakao-external');
  const btnClose = document.getElementById('btn-kakao-close');

  if (!banner) return;

  if (!env.isKakao || safeSessionGet(KAKAO_BANNER_DISMISS_KEY) === '1') {
    banner.hidden = true;
    return;
  }

  if (env.isAndroid) {
    if (bannerText) {
      bannerText.innerHTML =
        '카카오톡 안에서는 홈 화면 추가나 일부 기능이 제한될 수 있습니다. <strong>아래 버튼을 눌러 크롬·외부 브라우저로 열어주세요.</strong>';
    }
    if (btnExternal) {
      btnExternal.hidden = false;
      btnExternal.addEventListener('click', () => {
        window.location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(window.location.href)}`;
      });
    }
  } else {
    if (bannerText) {
      bannerText.innerHTML =
        '카카오톡 안에서는 홈 화면 추가와 음성 녹음이 제한될 수 있습니다. <strong class="kakao-ios-guide">우측 하단 공유·메뉴 버튼을 눌러 ‘Safari로 열기’를 선택해 주세요.</strong>';
    }
    if (btnExternal) {
      btnExternal.hidden = true;
    }
  }

  if (btnClose) {
    btnClose.addEventListener('click', () => {
      banner.hidden = true;
      safeSessionSet(KAKAO_BANNER_DISMISS_KEY, '1');
    });
  }

  banner.hidden = false;
}

function initShareActions() {
  const btnShareHub = document.getElementById('btn-share-hub');
  if (btnShareHub) {
    btnShareHub.addEventListener('click', () => {
      handleShareOrCopy({
        path: './',
        title: '신규 출시 앱 3종 사전 테스트',
        text: '별도 설치 없이 바로 체험할 수 있는 신규 앱 3종 테스트 허브입니다.',
      });
    });
  }

  document.querySelectorAll('[data-copy-path]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const path = btn.getAttribute('data-copy-path') || './';
      const absoluteUrl = new URL(path, window.location.href).href;
      handleCopyUrl(absoluteUrl);
    });
  });

  document.querySelectorAll('[data-share-path]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const path = btn.getAttribute('data-share-path') || './';
      const title = btn.getAttribute('data-share-title') || document.title;
      handleShareOrCopy({
        path,
        title,
        text: `${title} - 설치 없이 바로 눌러서 테스트해 보세요.`,
      });
    });
  });
}

function initInstallGuideTabs(env) {
  const tabs = Array.from(document.querySelectorAll('.guide-tab[role="tab"]'));
  if (tabs.length === 0) return;

  function activateTab(targetTab, shouldFocus = false) {
    tabs.forEach((tab) => {
      const isSelected = tab === targetTab;
      tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      tab.setAttribute('tabindex', isSelected ? '0' : '-1');

      const panelId = tab.getAttribute('aria-controls');
      if (panelId) {
        const panel = document.getElementById(panelId);
        if (panel) {
          panel.hidden = !isSelected;
        }
      }
    });

    if (shouldFocus) {
      targetTab.focus();
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      activateTab(tab, false);
    });

    tab.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        const delta = event.key === 'ArrowRight' ? 1 : -1;
        const nextIndex = (index + delta + tabs.length) % tabs.length;
        activateTab(tabs[nextIndex], true);
      }
    });
  });

  if (env.isAndroid) {
    const androidTab = document.getElementById('tab-android');
    if (androidTab) {
      activateTab(androidTab, false);
    }
  }
}

function bootstrap() {
  const env = detectEnv();
  initKakaoBanner(env);
  initShareActions();
  initInstallGuideTabs(env);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
