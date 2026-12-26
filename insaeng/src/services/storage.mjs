/**
 * 인생구도 로컬 상태 저장소 (회원가입 불필요, 100% 기기 로컬 저장, 결제 권한 변조 차단)
 */

const STORAGE_KEY = 'insaenggudo_beta_v1';
const memoryFallback = new Map();

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // 사파리 프라이빗 모드 등 보호
  }
  return {
    getItem: (k) => memoryFallback.get(k) ?? null,
    setItem: (k, v) => memoryFallback.set(k, String(v)),
    removeItem: (k) => memoryFallback.delete(k)
  };
}

export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultSettings() {
  return {
    gridType: 'thirds',
    aspectRatio: '4:3', // '4:3' | 'full' | '9:16' | '1:1'
    showGuideOverlay: true,
    guideOpacity: 88,
    guideColor: 'mint',
    showContour: false,
    autoAssist: true,
    videoAudio: false,
    mirrorGuide: false,
    autoShutter: false,
    askModeBanner: true,
    silentShutter: true,
    saveBothOriginalAndFilter: false
  };
}

export function createInitialState() {
  return {
    version: 2,
    activePoseId: 'travel_picnic_sunset',
    activeFilterId: 'iphone_6s',
    filterIntensity: 90,
    useCustomOverlay: false,
    favorites: ['full_leg_8ratio', 'cafe_table_half', 'travel_sea_horizon'],
    customGuides: [], // [{ id, name, edgeDataUrl, sensitivity, colorKey, createdAt }]
    recentShots: [], // 메모리/세션 내 최근 촬영·채점 요약 (용량 초과 방지를 위해 최대 6장 메타 보관)
    settings: createDefaultSettings(),
    monetization: {
      isPro: false,
      planType: null, // 'lifetime' | 'monthly' | null
      purchasedAt: null,
      adUnlockedDate: null, // 오늘 하루 보상형 광고로 PRO 포즈·필터 해금한 날짜
      bonusCustomSlots: 0
    }
  };
}

export function loadState() {
  const storage = getStorage();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    const defaults = createInitialState();
    return {
      version: 1,
      activePoseId: typeof parsed.activePoseId === 'string' ? parsed.activePoseId : defaults.activePoseId,
      activeFilterId: typeof parsed.activeFilterId === 'string' ? parsed.activeFilterId : defaults.activeFilterId,
      filterIntensity: Number.isFinite(Number(parsed.filterIntensity))
        ? Math.min(100, Math.max(0, Number(parsed.filterIntensity)))
        : defaults.filterIntensity,
      useCustomOverlay: Boolean(parsed.useCustomOverlay),
      favorites: Array.isArray(parsed.favorites)
        ? parsed.favorites.filter((x) => typeof x === 'string').slice(0, 30)
        : defaults.favorites,
      customGuides: Array.isArray(parsed.customGuides)
        ? parsed.customGuides.slice(0, 20).map(sanitizeCustomGuide).filter(Boolean)
        : [],
      recentShots: Array.isArray(parsed.recentShots) ? parsed.recentShots.slice(0, 6) : [],
      settings: {
        ...defaults.settings,
        ...(parsed.settings || {})
      },
      monetization: {
        isPro: Boolean(parsed.monetization?.isPro),
        planType: parsed.monetization?.planType || null,
        purchasedAt: parsed.monetization?.purchasedAt || null,
        adUnlockedDate: typeof parsed.monetization?.adUnlockedDate === 'string' ? parsed.monetization.adUnlockedDate : null,
        bonusCustomSlots: Math.max(0, Number(parsed.monetization?.bonusCustomSlots) || 0)
      }
    };
  } catch {
    return createInitialState();
  }
}

function sanitizeCustomGuide(item) {
  if (!item || typeof item !== 'object' || typeof item.edgeDataUrl !== 'string') return null;
  if (!item.edgeDataUrl.startsWith('data:image/')) return null;
  return {
    id: String(item.id || `cg_${Date.now()}`),
    name: String(item.name || '내 참고 구도').trim().slice(0, 30),
    edgeDataUrl: item.edgeDataUrl,
    sensitivity: Math.min(95, Math.max(10, Number(item.sensitivity) || 55)),
    colorKey: String(item.colorKey || 'mint'),
    createdAt: item.createdAt || new Date().toISOString()
  };
}

export function saveState(state) {
  const storage = getStorage();
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 커스텀 이미지 용량 초과 시 가장 오래된 1개 정리 후 재저장
    if (Array.isArray(state?.customGuides) && state.customGuides.length > 1) {
      const trimmed = { ...state, customGuides: state.customGuides.slice(0, -1) };
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      } catch {
        // 무시
      }
    }
  }
}

export function exportBackupJson(state) {
  // 결제 상태(monetization) 변조 방지를 위해 백업 JSON에서 제외
  const { monetization: _excluded, recentShots: _shots, ...safeData } = state || {};
  return JSON.stringify(
    {
      app: 'insaenggudo',
      exportedAt: new Date().toISOString(),
      data: safeData
    },
    null,
    2
  );
}

export function parseBackupJson(jsonText, currentState = null) {
  const parsed = JSON.parse(jsonText);
  const data = parsed?.app === 'insaenggudo' && parsed.data ? parsed.data : null;
  if (!data || typeof data !== 'object') {
    throw new Error('올바른 인생구도 백업 파일 형식이 아닙니다.');
  }
  const defaults = createInitialState();
  const preservedMonetization = currentState?.monetization
    ? { ...defaults.monetization, ...currentState.monetization, isPro: Boolean(currentState.monetization.isPro) }
    : { ...defaults.monetization };

  return {
    version: 1,
    activePoseId: typeof data.activePoseId === 'string' ? data.activePoseId : defaults.activePoseId,
    activeFilterId: typeof data.activeFilterId === 'string' ? data.activeFilterId : defaults.activeFilterId,
    filterIntensity: Number.isFinite(Number(data.filterIntensity))
      ? Math.min(100, Math.max(0, Number(data.filterIntensity)))
      : defaults.filterIntensity,
    useCustomOverlay: false,
    favorites: Array.isArray(data.favorites) ? data.favorites.filter((x) => typeof x === 'string') : defaults.favorites,
    customGuides: Array.isArray(data.customGuides)
      ? data.customGuides.slice(0, 20).map(sanitizeCustomGuide).filter(Boolean)
      : [],
    recentShots: currentState?.recentShots || [],
    settings: {
      ...defaults.settings,
      ...(data.settings || {})
    },
    monetization: preservedMonetization
  };
}

export function clearStoredState(prevState = null) {
  const prev = prevState || loadState();
  const next = createInitialState();
  // 스토어 결제 PRO 권한은 기기 데이터 초기화 시에도 유지 (스토어 동기화로 검증)
  if (prev?.monetization?.isPro) {
    next.monetization.isPro = true;
    next.monetization.planType = prev.monetization.planType;
    next.monetization.purchasedAt = prev.monetization.purchasedAt;
  }
  saveState(next);
  return next;
}
