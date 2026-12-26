import { SEASON_PASS_DURATION_MS, createFreeSubscription, getTodayKey, parseTimestampMs } from './storage.mjs';
import { getCapacitorPlatform, showNativeRewardedAd } from './admob-service.mjs';

export const PRICING_PLANS = {
  monthly: {
    id: 'monthly',
    productId: 'kr.gusulpass.pro.monthly',
    productCategory: 'SUBSCRIPTION',
    title: '구술패스 PRO 월간 구독',
    priceLabel: '월 4,900원',
    badge: '자동갱신 정기권',
    description: '48문항 전체 해금 · 무제한 모의면접 · 출퇴근 음성 듣기 · 광고 완전 제거',
    legalNotice: '매월 자동갱신 구독 상품입니다. 현재 구독 기간 종료 최소 24시간 전에 스토어 계정 설정(App Store / Google Play 정기 결제)에서 해지하지 않으면 월 4,900원이 자동 청구됩니다.'
  },
  season_pass: {
    id: 'season_pass',
    productId: 'kr.gusulpass.pro.season90',
    productCategory: 'NON_SUBSCRIPTION',
    title: '시험 시즌 합격패스 (90일)',
    priceLabel: '7,900원 (90일 이용권)',
    badge: '수험생 최다 선택',
    description: '실기·구술 시험 시즌 90일간 전 기능 무제한 · 비갱신 1회 결제',
    legalNotice: '비갱신 90일 기간제 이용권입니다. 1회 결제 시 구매일로부터 90일간 이용 가능하며, 자동 갱신되지 않고 만료 후 무료 상태로 자동 전환됩니다.'
  }
};

export const REVENUECAT_CONFIG = { iosApiKey: '', androidApiKey: '', entitlementId: 'pro' };
export const FREE_DAILY_MOCK_LIMIT = 1;
export const REWARDED_AD_BONUS_EXAMS = 2;
let revenueCatConfigured = false;

export function isProActive(state, nowMs = Date.now()) {
  const sub = state?.subscription;
  if (!sub || sub.isPro !== true) return false;
  const purchasedMs = parseTimestampMs(sub.purchasedAt);
  const expiresMs = parseTimestampMs(sub.expiresAt);
  if (sub.planType === 'season_pass') {
    const effectiveExp = Number.isFinite(expiresMs)
      ? expiresMs
      : (Number.isFinite(purchasedMs) ? purchasedMs + SEASON_PASS_DURATION_MS : NaN);
    return Number.isFinite(effectiveExp) && nowMs < effectiveExp;
  }
  if (sub.planType === 'monthly') {
    return !Number.isFinite(expiresMs) || nowMs < expiresMs;
  }
  return false;
}

export function isQuestionsUnlocked(state, todayKey = getTodayKey(), nowMs = Date.now()) {
  if (!state) return false;
  if (isProActive(state, nowMs)) return true;
  return state.dailyUsage?.adUnlockedDate === todayKey;
}

export function getRemainingMockExams(state, todayKey = getTodayKey(), nowMs = Date.now()) {
  if (isProActive(state, nowMs)) return Infinity;
  const usage = state?.dailyUsage;
  if (!usage || usage.dateKey !== todayKey) return FREE_DAILY_MOCK_LIMIT;
  const totalAllowance = FREE_DAILY_MOCK_LIMIT + (usage.bonusExamsGranted || 0);
  return Math.max(0, totalAllowance - (usage.mockExamsUsed || 0));
}

export function canStartMockExam(state, todayKey = getTodayKey(), nowMs = Date.now()) {
  return getRemainingMockExams(state, todayKey, nowMs) > 0;
}

export function consumeMockExamAttempt(state, todayKey = getTodayKey(), nowMs = Date.now()) {
  if (isProActive(state, nowMs)) return state;
  const usage = state.dailyUsage?.dateKey === todayKey
    ? state.dailyUsage
    : { dateKey: todayKey, mockExamsUsed: 0, bonusExamsGranted: 0, adUnlockedDate: null };
  return { ...state, dailyUsage: { ...usage, mockExamsUsed: (usage.mockExamsUsed || 0) + 1 } };
}

export function applyRewardedAdGrant(state, todayKey = getTodayKey()) {
  const usage = state.dailyUsage?.dateKey === todayKey
    ? state.dailyUsage
    : { dateKey: todayKey, mockExamsUsed: 0, bonusExamsGranted: 0, adUnlockedDate: null };
  return {
    ...state,
    dailyUsage: { ...usage, bonusExamsGranted: (usage.bonusExamsGranted || 0) + REWARDED_AD_BONUS_EXAMS, adUnlockedDate: todayKey }
  };
}

export function applyProActivation(state, planType = 'season_pass', receipt = {}) {
  const normalizedPlan = planType === 'monthly' ? 'monthly' : 'season_pass';
  const nowMs = Number.isFinite(receipt.nowMs) ? receipt.nowMs : Date.now();
  const rawPurchasedMs = parseTimestampMs(receipt.purchasedAt);
  const purchasedMs = Number.isFinite(rawPurchasedMs) ? rawPurchasedMs : nowMs;
  const rawExpMs = parseTimestampMs(receipt.expirationDate ?? receipt.expiresAt);
  const expiresAt = normalizedPlan === 'season_pass'
    ? (Number.isFinite(rawExpMs) ? rawExpMs : purchasedMs + SEASON_PASS_DURATION_MS)
    : (Number.isFinite(rawExpMs) ? rawExpMs : null);
  return {
    ...state,
    subscription: { isPro: true, planType: normalizedPlan, purchasedAt: new Date(purchasedMs).toISOString(), expiresAt }
  };
}

export function isNativeCapacitor() {
  return Boolean(typeof globalThis !== 'undefined' && globalThis.Capacitor?.isNativePlatform?.());
}
function getPurchasesPlugin() {
  return globalThis.Capacitor?.Plugins?.Purchases || globalThis.Capacitor?.Plugins?.InAppPurchase || null;
}

export async function initializeRevenueCat() {
  if (!isNativeCapacitor()) return { ready: false, reason: 'NOT_NATIVE' };
  const purchases = globalThis.Capacitor?.Plugins?.Purchases;
  if (!purchases || typeof purchases.configure !== 'function') return { ready: false, reason: 'PLUGIN_MISSING' };
  if (revenueCatConfigured) return { ready: true };
  const cfg = globalThis.__GUSULPASS_RC_CONFIG__ || REVENUECAT_CONFIG;
  const apiKey = String((getCapacitorPlatform() === 'ios' ? cfg.iosApiKey : cfg.androidApiKey) || '').trim();
  if (!apiKey || apiKey.includes('REPLACE_WITH')) return { ready: false, reason: 'API_KEY_NOT_CONFIGURED' };
  try {
    await purchases.configure({ apiKey });
    revenueCatConfigured = true;
    return { ready: true };
  } catch (err) {
    return { ready: false, reason: err?.message || 'RC_CONFIG_ERROR' };
  }
}

function extractEntitlementReceipt(customerInfo, fallbackPlan = 'season_pass', nowMs = Date.now()) {
  const entitlement = customerInfo?.entitlements?.active?.[REVENUECAT_CONFIG.entitlementId];
  if (!entitlement) return null;
  const prodId = entitlement.productIdentifier || '';
  const planType = prodId === PRICING_PLANS.monthly.productId ? 'monthly' : fallbackPlan;
  const purchasedMs = parseTimestampMs(entitlement.latestPurchaseDate || entitlement.originalPurchaseDate);
  const expMs = parseTimestampMs(entitlement.expirationDate);
  const effectiveExp = planType === 'season_pass'
    ? (Number.isFinite(expMs) ? expMs : (Number.isFinite(purchasedMs) ? purchasedMs + SEASON_PASS_DURATION_MS : nowMs + SEASON_PASS_DURATION_MS))
    : (Number.isFinite(expMs) ? expMs : null);
  if (Number.isFinite(effectiveExp) && nowMs >= effectiveExp) return null;

  return {
    planType,
    purchasedAt: Number.isFinite(purchasedMs) ? new Date(purchasedMs).toISOString() : new Date(nowMs).toISOString(),
    expiresAt: effectiveExp
  };
}

/**
 * 앱 실행/복귀 시 스토어 구독 갱신 상태 실시간 조회 (새-2 & 신-1 해결)
 */
export async function syncSubscriptionFromStore(currentState, nowMs = Date.now()) {
  const iap = getPurchasesPlugin();
  if (!isNativeCapacitor() || !iap || typeof iap.getCustomerInfo !== 'function') {
    return { synced: false, state: currentState, subscription: null };
  }
  await initializeRevenueCat();
  try {
    const res = await iap.getCustomerInfo();
    const info = res?.customerInfo ?? res;
    if (!info?.entitlements) return { synced: false, state: currentState, subscription: null };
    const receipt = extractEntitlementReceipt(info, currentState?.subscription?.planType || 'season_pass', nowMs);
    if (receipt) {
      const nextState = applyProActivation(currentState, receipt.planType, { ...receipt, nowMs });
      return { synced: true, active: true, subscription: nextState.subscription, state: nextState };
    }
    const freeSub = createFreeSubscription();
    return { synced: true, active: false, subscription: freeSub, state: { ...currentState, subscription: freeSub } };
  } catch {
    return { synced: false, state: currentState, subscription: null };
  }
}

export function mergeSyncedSubscription(latestState, syncResult, { didPurchaseWhileSyncing = false, nowMs = Date.now() } = {}) {
  if (!syncResult?.synced || !syncResult.subscription || didPurchaseWhileSyncing) {
    return { state: latestState, changed: false, proStatusChanged: false };
  }
  const p = latestState?.subscription || createFreeSubscription();
  const n = syncResult.subscription;
  if (p.isPro === n.isPro && p.planType === n.planType && p.expiresAt === n.expiresAt && p.purchasedAt === n.purchasedAt) {
    return { state: latestState, changed: false, proStatusChanged: false };
  }
  const merged = { ...latestState, subscription: n };
  return { state: merged, changed: true, proStatusChanged: isProActive(latestState, nowMs) !== isProActive(merged, nowMs) };
}

export async function triggerRewardedVideoAd() {
  return showNativeRewardedAd();
}

export async function triggerInAppPurchase(planType = 'season_pass') {
  const plan = PRICING_PLANS[planType] || PRICING_PLANS.season_pass;
  const iap = getPurchasesPlugin();
  if (!isNativeCapacitor() || !iap) {
    if (typeof window !== 'undefined' && window.confirm('[지인 테스트 모드 · 결제 0원] 실제 결제 없이 구술패스 PRO(48문항 전체·무제한 면접·연속 오디오북)를 바로 켜서 체험하시겠어요?')) { const now = Date.now(); return { ok: true, source: 'beta_test', planType: plan.id, purchasedAt: new Date(now).toISOString(), expiresAt: plan.id === 'season_pass' ? now + SEASON_PASS_DURATION_MS : null }; }
    return { ok: false, code: 'STORE_UNAVAILABLE', message: '인앱 결제는 App Store · Google Play에서 설치한 정식 모바일 앱에서만 이용할 수 있습니다.' };
  }
  await initializeRevenueCat();
  try {
    if (typeof iap.getOfferings === 'function' && typeof iap.purchasePackage === 'function') {
      const offerings = await iap.getOfferings();
      const matchedPkg = offerings?.current?.availablePackages?.find((p) => p?.product?.identifier === plan.productId);
      if (matchedPkg) {
        const res = await iap.purchasePackage({ aPackage: matchedPkg });
        const receipt = extractEntitlementReceipt(res?.customerInfo ?? res, plan.id);
        return receipt ? { ok: true, source: 'revenuecat_offering', ...receipt } : { ok: false, code: 'ENTITLEMENT_INACTIVE', message: '결제 승인이 확인되지 않았습니다.' };
      }
    }
    if (typeof iap.purchaseStoreProduct === 'function' && typeof iap.getProducts === 'function') {
      let resProducts = await iap.getProducts({ productIdentifiers: [plan.productId], type: plan.productCategory });
      if (!resProducts?.products?.length && plan.productCategory === 'NON_SUBSCRIPTION') {
        resProducts = await iap.getProducts({ productIdentifiers: [plan.productId], type: 'inapp' });
      }
      if (!resProducts?.products?.length) {
        return { ok: false, code: 'PRODUCT_NOT_FOUND', message: '스토어 상품 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.' };
      }
      const res = await iap.purchaseStoreProduct({ product: resProducts.products[0] });
      const receipt = extractEntitlementReceipt(res?.customerInfo ?? res, plan.id);
      return receipt ? { ok: true, source: 'revenuecat', ...receipt } : { ok: false, code: 'ENTITLEMENT_INACTIVE', message: '결제 승인이 확인되지 않았습니다.' };
    }
    if (typeof iap.purchaseProduct === 'function') {
      const res = await iap.purchaseProduct({ productId: plan.productId, productIdentifier: plan.productId, type: plan.productCategory });
      const receipt = extractEntitlementReceipt(res?.customerInfo ?? res, plan.id);
      if (receipt) return { ok: true, source: 'capacitor_iap', ...receipt };
    }
    return { ok: false, code: 'PURCHASE_FAILED', message: '스토어 결제 모듈 응답을 확인할 수 없습니다.' };
  } catch (err) {
    if (err?.userCancelled) return { ok: false, code: 'USER_CANCELLED', message: '결제가 취소되었습니다.' };
    return { ok: false, code: 'PURCHASE_ERROR', message: '결제 처리 중 오류가 발생했습니다. 네트워크 또는 스토어 계정을 확인해 주세요.' };
  }
}

export async function triggerRestorePurchases() {
  const iap = getPurchasesPlugin();
  if (!isNativeCapacitor() || !iap || typeof iap.restorePurchases !== 'function') {
    return { ok: false, code: 'STORE_UNAVAILABLE', message: '구매 내역 복원은 App Store · Google Play에서 설치한 모바일 앱에서 이용할 수 있습니다.' };
  }
  await initializeRevenueCat();
  try {
    const res = await iap.restorePurchases();
    const receipt = extractEntitlementReceipt(res?.customerInfo || res, 'season_pass');
    if (!receipt) {
      return { ok: false, code: 'NO_ACTIVE_PURCHASE', message: '현재 계정에 활성화된 PRO 구독 또는 유효한 90일 합격패스 내역이 없습니다.' };
    }
    return { ok: true, ...receipt, message: '구매 내역이 확인되어 구술패스 PRO 이용권을 복원했습니다.' };
  } catch {
    return { ok: false, code: 'RESTORE_ERROR', message: '스토어 구매 내역을 조회하는 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.' };
  }
}
