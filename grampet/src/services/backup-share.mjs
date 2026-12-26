import { exportStateJson } from './storage.mjs';

export async function exportAndShareBackup(state, todayStr) {
  const jsonText = exportStateJson(state);
  const fileName = `grampet-backup-${todayStr}.json`;

  // 1. Capacitor native Filesystem + Share
  const capPlugins = typeof globalThis !== 'undefined' ? globalThis.Capacitor?.Plugins : null;
  if (capPlugins?.Filesystem && capPlugins?.Share) {
    try {
      const writeRes = await capPlugins.Filesystem.writeFile({
        path: fileName,
        data: jsonText,
        directory: 'CACHE',
        encoding: 'utf8'
      });
      if (writeRes?.uri) {
        await capPlugins.Share.share({
          title: fileName,
          url: writeRes.uri
        });
        return { method: 'capacitor_share', success: true };
      }
    } catch (err) {
      if (err?.name === 'AbortError' || String(err?.message || '').toLowerCase().includes('cancel')) {
        return { method: 'capacitor_share', success: false, cancelled: true };
      }
    }
  }

  // 2. Mobile / Web Share API with File support
  if (typeof navigator !== 'undefined' && typeof navigator.canShare === 'function' && typeof File === 'function') {
    try {
      const file = new File([jsonText], fileName, { type: 'application/json' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: fileName,
          files: [file]
        });
        return { method: 'web_share', success: true };
      }
    } catch (err) {
      if (err?.name === 'AbortError') {
        return { method: 'web_share', success: false, cancelled: true };
      }
    }
  }

  // 3. Desktop Blob download fallback
  if (typeof document !== 'undefined' && typeof Blob === 'function') {
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { method: 'blob_download', success: true };
  }

  return { method: 'none', success: false };
}
