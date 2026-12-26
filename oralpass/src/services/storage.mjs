const STORAGE_KEY = 'gusulpass_beta_v1';
export const SEASON_PASS_DURATION_MS = 90 * 24 * 60 * 60 * 1000;

const memoryStore = new Map();

function getStorageBackend() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // localStorage 접근 제한 시 메모리 폴백 사용
  }
  return {
    getItem: (k) => (memoryStore.has(k) ? memoryStore.get(k) : null),
    setItem: (k, v) => memoryStore.set(k, String(v)),
    removeItem: (k) => memoryStore.delete(k)
  };
}

export function parseTimestampMs(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const trimmed = value.trim();
    if (/^\d+$/.test(trimmed)) return Number(trimmed);
    return Date.parse(trimmed);
  }
  return NaN;
}

export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createFreeSubscription() {
  return { isPro: false, planType: 'free', purchasedAt: null, expiresAt: null };
}

export function normalizeSubscription(rawSub, nowMs = Date.now()) {
  if (!rawSub || typeof rawSub !== 'object' || rawSub.isPro !== true) {
    return createFreeSubscription();
  }
  const planType = rawSub.planType === 'monthly'
    ? 'monthly'
    : rawSub.planType === 'season_pass'
      ? 'season_pass'
      : 'free';
  if (planType === 'free') return createFreeSubscription();

  const purchasedMs = parseTimestampMs(rawSub.purchasedAt);
  let expiresMs = parseTimestampMs(rawSub.expiresAt);

  if (planType === 'season_pass') {
    if (!Number.isFinite(expiresMs) && Number.isFinite(purchasedMs)) {
      expiresMs = purchasedMs + SEASON_PASS_DURATION_MS;
    }
    if (!Number.isFinite(expiresMs) || nowMs >= expiresMs) return createFreeSubscription();
  } else if (Number.isFinite(expiresMs) && nowMs >= expiresMs) {
    return createFreeSubscription();
  }

  return {
    isPro: true,
    planType,
    purchasedAt: Number.isFinite(purchasedMs) ? new Date(purchasedMs).toISOString() : null,
    expiresAt: Number.isFinite(expiresMs) ? expiresMs : null
  };
}

export function createInitialState(todayKey = getTodayKey()) {
  return {
    version: 2,
    examHistory: [],
    bookmarks: [],
    anatomyStates: {},
    quizStats: { totalPlayed: 0, bestRate: 0, lastRate: 0 },
    dailyUsage: { dateKey: todayKey, mockExamsUsed: 0, bonusExamsGranted: 0, adUnlockedDate: null },
    subscription: createFreeSubscription()
  };
}

export function normalizeState(raw, todayKey = getTodayKey(), nowMs = Date.now()) {
  const base = createInitialState(todayKey);
  if (!raw || typeof raw !== 'object') return base;

  const usage = raw.dailyUsage && raw.dailyUsage.dateKey === todayKey
    ? {
        dateKey: todayKey,
        mockExamsUsed: Number(raw.dailyUsage.mockExamsUsed) || 0,
        bonusExamsGranted: Number(raw.dailyUsage.bonusExamsGranted) || 0,
        adUnlockedDate: raw.dailyUsage.adUnlockedDate === todayKey ? todayKey : null
      }
    : base.dailyUsage;

  return {
    version: 2,
    examHistory: Array.isArray(raw.examHistory) ? raw.examHistory.slice(0, 50) : [],
    bookmarks: Array.isArray(raw.bookmarks) ? Array.from(new Set(raw.bookmarks)) : [],
    anatomyStates: raw.anatomyStates && typeof raw.anatomyStates === 'object' ? { ...raw.anatomyStates } : {},
    quizStats: {
      totalPlayed: Number(raw.quizStats?.totalPlayed) || 0,
      bestRate: Number(raw.quizStats?.bestRate) || 0,
      lastRate: Number(raw.quizStats?.lastRate) || 0
    },
    dailyUsage: usage,
    subscription: normalizeSubscription(raw.subscription, nowMs)
  };
}

export function loadState(todayKey = getTodayKey(), nowMs = Date.now()) {
  const raw = getStorageBackend().getItem(STORAGE_KEY);
  if (!raw) return createInitialState(todayKey);
  try {
    return normalizeState(JSON.parse(raw), todayKey, nowMs);
  } catch {
    return createInitialState(todayKey);
  }
}

export function saveState(state, todayKey = getTodayKey(), nowMs = Date.now()) {
  const normalized = normalizeState(state, todayKey, nowMs);
  getStorageBackend().setItem(STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
}

export function toggleBookmarkInState(state, questionId) {
  const bookmarks = state.bookmarks.includes(questionId)
    ? state.bookmarks.filter((id) => id !== questionId)
    : [...state.bookmarks, questionId];
  return { ...state, bookmarks };
}

export function setAnatomyCardState(state, cardId, status) {
  const nextStates = { ...state.anatomyStates };
  if (!status || nextStates[cardId] === status) delete nextStates[cardId];
  else nextStates[cardId] = status;
  return { ...state, anatomyStates: nextStates };
}

export function recordExamResult(state, entry) {
  return { ...state, examHistory: [entry, ...state.examHistory].slice(0, 50) };
}

export function recordQuizResult(state, correctCount, totalCount) {
  const rate = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  return {
    ...state,
    quizStats: {
      totalPlayed: (state.quizStats.totalPlayed || 0) + 1,
      bestRate: Math.max(state.quizStats.bestRate || 0, rate),
      lastRate: rate
    }
  };
}

export function exportBackupJson(state) {
  const normalized = normalizeState(state);
  return JSON.stringify({
    app: '구술패스',
    version: 2,
    exportedAt: new Date().toISOString(),
    data: {
      examHistory: normalized.examHistory,
      bookmarks: normalized.bookmarks,
      anatomyStates: normalized.anatomyStates,
      quizStats: normalized.quizStats
    }
  }, null, 2);
}

export function parseBackupJson(rawText, currentStateOrTodayKey = null, maybeTodayKey = getTodayKey()) {
  const isSecondString = typeof currentStateOrTodayKey === 'string';
  const todayKey = isSecondString ? currentStateOrTodayKey : maybeTodayKey;
  const prev = (!isSecondString && currentStateOrTodayKey && typeof currentStateOrTodayKey === 'object')
    ? normalizeState(currentStateOrTodayKey, todayKey)
    : createInitialState(todayKey);

  const parsed = JSON.parse(rawText);
  const payload = parsed?.data && typeof parsed.data === 'object' ? parsed.data : parsed;
  if (!payload || typeof payload !== 'object' || (!('examHistory' in payload) && !('anatomyStates' in payload) && !('bookmarks' in payload))) {
    throw new Error('올바른 구술패스 백업 파일 형식이 아닙니다.');
  }

  return normalizeState({
    examHistory: payload.examHistory,
    bookmarks: payload.bookmarks,
    anatomyStates: payload.anatomyStates,
    quizStats: payload.quizStats,
    dailyUsage: prev.dailyUsage,
    subscription: prev.subscription
  }, todayKey);
}

export function clearAllSavedState(currentState = null, todayKey = getTodayKey()) {
  const preservedSub = normalizeSubscription(currentState?.subscription);
  return saveState({ ...createInitialState(todayKey), subscription: preservedSub }, todayKey);
}

export async function shareOrDownloadBackup(state) {
  const json = exportBackupJson(state);
  const fileName = `gusulpass-backup-${getTodayKey()}.json`;
  const cap = typeof globalThis !== 'undefined' ? globalThis.Capacitor : null;
  const fsPlugin = cap?.Plugins?.Filesystem;
  const sharePlugin = cap?.Plugins?.Share;

  if (cap?.isNativePlatform?.() && fsPlugin?.writeFile && sharePlugin?.share) {
    const writeRes = await fsPlugin.writeFile({ path: fileName, data: json, directory: 'CACHE', encoding: 'utf8' });
    const uri = writeRes?.uri || (await fsPlugin.getUri({ path: fileName, directory: 'CACHE' }))?.uri;
    await sharePlugin.share({ title: '구술패스 학습 백업', url: uri, dialogTitle: '백업 파일 저장 및 공유' });
    return { ok: true, method: 'capacitor_share' };
  }

  if (typeof navigator !== 'undefined' && typeof navigator.canShare === 'function' && typeof File === 'function') {
    const file = new File([json], fileName, { type: 'application/json' });
    if (navigator.canShare({ files: [file] })) {
      await navigator.share({ title: '구술패스 학습 백업', files: [file] });
      return { ok: true, method: 'web_share' };
    }
  }

  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body?.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return { ok: true, method: 'download' };
}
