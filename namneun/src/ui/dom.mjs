/**
 * 공통 DOM / 모달 / 토스트 / 멀티플랫폼(Capacitor · 모바일 공유 시트 · 웹 Blob) 파일 저장 헬퍼
 */

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

let toastTimer = null;

export function showToast(message, duration = 2800) {
  const el = document.getElementById('app-toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('is-visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('is-visible');
  }, duration);
}

export function openModal({ title, bodyHtml, footerHtml = '' }) {
  const backdrop = document.getElementById('app-modal');
  const titleEl = document.getElementById('modal-title');
  const bodyEl = document.getElementById('modal-body');
  const footerEl = document.getElementById('modal-footer');
  if (!backdrop || !titleEl || !bodyEl || !footerEl) return;

  titleEl.textContent = title;
  bodyEl.innerHTML = bodyHtml;
  footerEl.innerHTML = footerHtml;
  backdrop.hidden = false;
  backdrop.setAttribute('aria-hidden', 'false');
  const closeBtn = backdrop.querySelector('[data-action="close-modal"]');
  closeBtn?.focus();
}

export function closeModal() {
  const backdrop = document.getElementById('app-modal');
  if (!backdrop) return;
  backdrop.hidden = true;
  backdrop.setAttribute('aria-hidden', 'true');
}

export async function copyToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fallback below
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  return ok;
}

function isMobileSharePreferred() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/Android|iPhone|iPad|iPod/i.test(ua)) return true;
  if (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) return true;
  return false;
}

export async function downloadTextFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const plugins = typeof window !== 'undefined' ? window.Capacitor?.Plugins : null;

  // 1) Capacitor Filesystem + Share 네이티브 공유 시트
  if (plugins?.Filesystem?.writeFile && plugins?.Share?.share) {
    try {
      const written = await plugins.Filesystem.writeFile({
        path: filename,
        data: content,
        directory: 'CACHE',
        encoding: 'utf8'
      });
      const uri =
        written?.uri ||
        (await plugins.Filesystem.getUri?.({ path: filename, directory: 'CACHE' }))?.uri;
      if (uri) {
        await plugins.Share.share({
          title: filename,
          url: uri,
          dialogTitle: `${filename} 저장 또는 공유`
        });
        return { ok: true, method: 'capacitor_share' };
      }
    } catch (err) {
      const msg = String(err?.message || '').toLowerCase();
      if (msg.includes('cancel')) return { ok: false, cancelled: true, method: 'capacitor_share' };
    }
  }

  // 2) 모바일 브라우저 Web Share API (navigator.canShare 파일 공유)
  if (
    isMobileSharePreferred() &&
    typeof File === 'function' &&
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    typeof navigator.share === 'function'
  ) {
    try {
      const cleanMime = mimeType.split(';')[0] || 'text/plain';
      const file = new File([content], filename, { type: cleanMime });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: filename });
        return { ok: true, method: 'web_share' };
      }
    } catch (err) {
      if (err?.name === 'AbortError') return { ok: false, cancelled: true, method: 'web_share' };
    }
  }

  // 3) 데스크톱 브라우저 표준 Blob 다운로드
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { ok: true, method: 'blob_download' };
}
