import {
  PLATFORM_ORDER,
  PLATFORM_META,
  PLATFORM_PRESETS,
  calculateMargin,
  reverseCalculatePrice
} from '../core/calculator.mjs';
import { SAMPLE_MENU_SETS } from '../data/industry-benchmarks.mjs';

export { SAMPLE_MENU_SETS };

const STORAGE_KEY = 'namneunbaedal_beta_v1';
const memoryFallback = new Map();

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // private mode fallback
  }
  return {
    getItem: (k) => memoryFallback.get(k) ?? null,
    setItem: (k, v) => memoryFallback.set(k, String(v)),
    removeItem: (k) => memoryFallback.delete(k)
  };
}

export function createDefaultSettings() {
  return {
    taxMode: 'cashflow',
    roundUnit: 100,
    platforms: {
      baemin: { tierId: 'tier1', custom: false, ...PLATFORM_PRESETS.baemin.tier1 },
      coupang: { tierId: 'tier1', custom: false, ...PLATFORM_PRESETS.coupang.tier1 },
      yogiyo: { tierId: 'basic', custom: false, ...PLATFORM_PRESETS.yogiyo.basic },
      ddangyo: { tierId: 'standard', custom: false, ...PLATFORM_PRESETS.ddangyo.standard }
    }
  };
}

export function createDefaultDraft() {
  return {
    calcMode: 'reverse',
    targetType: 'amount',
    industryId: 'cafe',
    menuName: '아메리카노+소금빵 세트',
    storePrice: 8500,
    foodCost: 2300,
    packCost: 600,
    ownerCoupon: 0,
    targetAmount: 5600,
    targetRate: 30,
    currentDeliveryPrice: 11000,
    syncTargetWithStore: true
  };
}

export function createDefaultBepTax() {
  return {
    monthlyRent: 1800000,
    monthlyLabor: 2500000,
    monthlyUtilities: 700000,
    targetMonthlyProfit: 3000000,
    useAutoAvgProfit: true,
    manualUnitProfit: 5000,
    operatingDays: 26,
    businessType: 'small_indiv',
    exemptRatioPct: 60,
    cardTierId: 'under_300m',
    checkedChecklist: []
  };
}

export function createInitialState() {
  return {
    version: 2,
    settings: createDefaultSettings(),
    menus: [],
    monetization: { isPro: false, bonusSlots: 0, adViews: 0 },
    draft: createDefaultDraft(),
    bepTax: createDefaultBepTax()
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
      version: 2,
      settings: {
        ...defaults.settings,
        ...(parsed.settings || {}),
        platforms: {
          ...defaults.settings.platforms,
          ...(parsed.settings?.platforms || {})
        }
      },
      menus: Array.isArray(parsed.menus) ? parsed.menus : [],
      monetization: {
        isPro: Boolean(parsed.monetization?.isPro),
        bonusSlots: Math.max(0, Number(parsed.monetization?.bonusSlots) || 0),
        adViews: Math.max(0, Number(parsed.monetization?.adViews) || 0)
      },
      draft: { ...defaults.draft, ...(parsed.draft || {}) },
      bepTax: {
        ...defaults.bepTax,
        ...(parsed.bepTax || {}),
        checkedChecklist: Array.isArray(parsed.bepTax?.checkedChecklist) ? parsed.bepTax.checkedChecklist : []
      }
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state) {
  const storage = getStorage();
  storage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function makeMenuRecord(input) {
  const id = `menu_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    name: String(input.name || '새 메뉴').trim().slice(0, 40),
    industryId: input.industryId || 'cafe',
    storePrice: Math.max(0, Number(input.storePrice) || 0),
    foodCost: Math.max(0, Number(input.foodCost) || 0),
    packCost: Math.max(0, Number(input.packCost) || 0),
    ownerCoupon: Math.max(0, Number(input.ownerCoupon) || 0),
    targetType: input.targetType === 'rate' ? 'rate' : 'amount',
    targetValue: Math.max(0, Number(input.targetValue) || 0),
    currentDeliveryPrice: Math.max(0, Number(input.currentDeliveryPrice) || 0),
    updatedAt: new Date().toISOString()
  };
}

export function exportMenusToCsv(menus, settings) {
  const headers = [
    '메뉴명',
    '매장판매가',
    '식재료원가',
    '포장용기비',
    '사장님쿠폰',
    '현재배달가',
    ...PLATFORM_ORDER.flatMap((pid) => {
      const name = PLATFORM_META[pid].name;
      return [
        `${name}_권장판매가`,
        `${name}_권장가_통장차익(부가세전)`,
        `${name}_권장가_실질순익(부가세반영)`,
        `${name}_현재가_통장차익(부가세전)`,
        `${name}_현재가_실질순익(부가세반영)`
      ];
    })
  ];

  const rows = menus.map((m) => {
    const platformCols = PLATFORM_ORDER.flatMap((pid) => {
      const cfg = settings.platforms[pid];
      const baseParams = {
        foodCost: m.foodCost,
        packCost: m.packCost,
        ownerCoupon: m.ownerCoupon,
        brokerRate: cfg.brokerRate,
        pgRate: cfg.pgRate,
        ownerDeliveryFee: cfg.ownerDeliveryFee
      };
      const rev = reverseCalculatePrice({
        ...baseParams,
        targetType: m.targetType,
        targetAmount: m.targetValue,
        targetRate: m.targetValue,
        taxMode: settings.taxMode,
        roundUnit: settings.roundUnit
      });
      const recCash = rev.impossible ? '-' : calculateMargin({ ...baseParams, salePrice: rev.recommendedPrice, taxMode: 'cashflow' }).netProfit;
      const recVat = rev.impossible ? '-' : calculateMargin({ ...baseParams, salePrice: rev.recommendedPrice, taxMode: 'vat_adjusted' }).netProfit;
      const curSale = m.currentDeliveryPrice || rev.recommendedPrice;
      const curCash = calculateMargin({ ...baseParams, salePrice: curSale, taxMode: 'cashflow' }).netProfit;
      const curVat = calculateMargin({ ...baseParams, salePrice: curSale, taxMode: 'vat_adjusted' }).netProfit;
      return [rev.impossible ? '역산불가' : rev.recommendedPrice, recCash, recVat, curCash, curVat];
    });

    return [
      `"${String(m.name).replace(/"/g, '""')}"`,
      m.storePrice,
      m.foodCost,
      m.packCost,
      m.ownerCoupon,
      m.currentDeliveryPrice,
      ...platformCols
    ].join(',');
  });

  return `\uFEFF${[headers.join(','), ...rows].join('\n')}`;
}

export function exportBackupJson(state) {
  const { monetization: _excluded, ...safeData } = state || {};
  return JSON.stringify(
    {
      app: 'namneunbaedal',
      exportedAt: new Date().toISOString(),
      data: safeData
    },
    null,
    2
  );
}

export function parseBackupJson(jsonText, currentState = null) {
  const parsed = JSON.parse(jsonText);
  const data = parsed?.app === 'namneunbaedal' && parsed.data ? parsed.data : parsed;
  if (!data || typeof data !== 'object' || !Array.isArray(data.menus)) {
    throw new Error('올바른 남는배달 백업 파일 형식이 아닙니다.');
  }
  const defaults = createInitialState();
  const preservedMonetization = currentState?.monetization
    ? {
        isPro: Boolean(currentState.monetization.isPro),
        bonusSlots: Math.max(0, Number(currentState.monetization.bonusSlots) || 0),
        adViews: Math.max(0, Number(currentState.monetization.adViews) || 0)
      }
    : { ...defaults.monetization };

  return {
    version: 2,
    settings: {
      ...defaults.settings,
      ...(data.settings || {}),
      platforms: {
        ...defaults.settings.platforms,
        ...(data.settings?.platforms || {})
      }
    },
    menus: data.menus.map((m) => makeMenuRecord(m)),
    monetization: preservedMonetization,
    draft: { ...defaults.draft, ...(data.draft || {}) },
    bepTax: {
      ...defaults.bepTax,
      ...(data.bepTax || {}),
      checkedChecklist: Array.isArray(data.bepTax?.checkedChecklist) ? data.bepTax.checkedChecklist : []
    }
  };
}

export function clearStoredState(prevState = null) {
  const preservedIsPro = Boolean(prevState?.monetization?.isPro || loadState()?.monetization?.isPro);
  const next = createInitialState();
  next.monetization.isPro = preservedIsPro;
  saveState(next);
  return next;
}
