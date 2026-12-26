export const FREE_PET_LIMIT = 1;
export const MAX_REWARD_SLOTS = 1;
export const REVENUECAT_ENTITLEMENT_ID = 'pro';

export const DEFAULT_REVENUECAT_KEYS = Object.freeze({
  ios: '',
  android: ''
});

export const DEFAULT_ADMOB_AD_UNITS = Object.freeze({
  ios: Object.freeze({ appId: '', banner: '', rewarded: '' }),
  android: Object.freeze({ appId: '', banner: '', rewarded: '' })
});

const GOOGLE_SAMPLE_APP_PUB = '3940256099942544';

let rcConfigured = false;
let admobInitialized = false;
let admobInitPromise = null;

export function resetMonetizationForTests() {
  rcConfigured = false;
  admobInitialized = false;
  admobInitPromise = null;
}

export function getNativePlatform() {
  if (typeof globalThis === 'undefined' || !globalThis.Capacitor) return 'web';
  const platform = globalThis.Capacitor.getPlatform?.() || 'web';
  return platform === 'ios' || platform === 'android' ? platform : 'web';
}

export function isConfiguredAdUnit(adUnitId) {
  const id = String(adUnitId || '').trim();
  if (!/^ca-app-pub-\d{16}\/\d{10}$/.test(id)) return false;
  return !id.includes(GOOGLE_SAMPLE_APP_PUB);
}

export function isConfiguredRevenueCatKey(apiKey) {
  return /^(appl|goog)_[A-Za-z0-9]{12,}$/.test(String(apiKey || '').trim());
}

function resolveAdUnit(kind) {
  const platform = getNativePlatform();
  if (platform !== 'ios' && platform !== 'android') return '';
  const custom = globalThis.__GRAMPET_ADMOB_UNITS__?.[platform]?.[kind];
  const candidate = custom ?? DEFAULT_ADMOB_AD_UNITS[platform][kind];
  return isConfiguredAdUnit(candidate) ? String(candidate).trim() : '';
}

function resolveRevenueCatKey() {
  const platform = getNativePlatform();
  if (platform !== 'ios' && platform !== 'android') return '';
  const custom = globalThis.__GRAMPET_RC_KEYS__?.[platform];
  const candidate = custom ?? DEFAULT_REVENUECAT_KEYS[platform];
  return isConfiguredRevenueCatKey(candidate) ? String(candidate).trim() : '';
}

export function getAllowedPetLimit(state) {
  if (state?.pro?.isPro) return Infinity;
  const bonus = Math.min(MAX_REWARD_SLOTS, Math.max(0, Number(state?.pro?.extraSlotsUnlocked) || 0));
  return FREE_PET_LIMIT + bonus;
}

export function canAddPet(state) {
  if (!state) return false;
  if (state.pro?.isPro) return true;
  return state.pets.length < getAllowedPetLimit(state);
}

export function canWatchRewardAdForSlot(state) {
  if (!state || state.pro?.isPro) return false;
  return (Number(state.pro?.extraSlotsUnlocked) || 0) < MAX_REWARD_SLOTS;
}

export function hasCapacitorNativeAds() {
  return getNativePlatform() !== 'web' && Boolean(globalThis.Capacitor?.Plugins?.AdMob);
}

export function hasCapacitorIAP() {
  return getNativePlatform() !== 'web' && Boolean(globalThis.Capacitor?.Plugins?.Purchases);
}

export function extractActiveProEntitlement(payload) {
  const info = payload?.customerInfo ?? payload;
  return Boolean(info?.entitlements?.active?.[REVENUECAT_ENTITLEMENT_ID]);
}

export async function initRevenueCat() {
  if (!hasCapacitorIAP()) return { configured: false, isPro: null };
  const purchases = globalThis.Capacitor.Plugins.Purchases;
  const apiKey = resolveRevenueCatKey();
  try {
    if (!rcConfigured) {
      if (!apiKey || typeof purchases.configure !== 'function') {
        return { configured: false, isPro: null };
      }
      await purchases.configure({ apiKey });
      rcConfigured = true;
    }
    if (typeof purchases.getCustomerInfo === 'function') {
      const info = await purchases.getCustomerInfo();
      return { configured: true, isPro: extractActiveProEntitlement(info) };
    }
    return { configured: true, isPro: null };
  } catch {
    return { configured: false, isPro: null };
  }
}

export async function initAdMobWithConsent() {
  if (!hasCapacitorNativeAds()) return false;
  if (admobInitialized) return true;
  if (admobInitPromise) return admobInitPromise;

  const adMob = globalThis.Capacitor.Plugins.AdMob;
  admobInitPromise = (async () => {
    try {
      if (typeof adMob.requestConsentInfo === 'function') {
        const consent = await adMob.requestConsentInfo();
        if (
          consent?.isConsentFormAvailable &&
          (consent?.status === 'REQUIRED' || consent?.status === 1) &&
          typeof adMob.showConsentForm === 'function'
        ) {
          await adMob.showConsentForm();
        }
      }
      if (getNativePlatform() === 'ios' && typeof adMob.requestTrackingAuthorization === 'function') {
        let status = 'notDetermined';
        if (typeof adMob.trackingAuthorizationStatus === 'function') {
          const res = await adMob.trackingAuthorizationStatus();
          status = res?.status || status;
        }
        if (status === 'notDetermined') {
          await adMob.requestTrackingAuthorization();
        }
      }
      if (typeof adMob.initialize === 'function') {
        await adMob.initialize({ initializeForTesting: false });
      }
      admobInitialized = true;
      return true;
    } catch {
      return false;
    } finally {
      admobInitPromise = null;
    }
  })();

  return admobInitPromise;
}

export async function triggerRewardedAd() {
  if (!hasCapacitorNativeAds()) {
    if (typeof window !== 'undefined' && window.confirm('[지인 테스트 모드 · 무료] 광고 시청 완료로 처리하고 반려동물 슬롯 +1칸을 바로 열어볼까요?')) return { success: true, reason: 'reward_earned' };
    return { success: false, reason: 'ads_unavailable' };
  }
  const adId = resolveAdUnit('rewarded');
  if (!adId) {
    return { success: false, reason: 'ad_unit_not_configured' };
  }
  try {
    await initAdMobWithConsent();
    const adMob = globalThis.Capacitor.Plugins.AdMob;
    if (typeof adMob.prepareRewardVideoAd !== 'function' || typeof adMob.showRewardVideoAd !== 'function') {
      return { success: false, reason: 'ads_unavailable' };
    }
    await adMob.prepareRewardVideoAd({ adId });
    const rewardItem = await adMob.showRewardVideoAd();
    const earned = Boolean(rewardItem && (Number(rewardItem.amount) > 0 || rewardItem.type));
    if (!earned) {
      return { success: false, reason: 'reward_not_earned' };
    }
    return { success: true, reason: 'reward_earned' };
  } catch {
    return { success: false, reason: 'ad_failed' };
  }
}

export async function triggerProPurchase() {
  if (!hasCapacitorIAP()) {
    if (typeof window !== 'undefined' && window.confirm('[지인 테스트 모드 · 결제 0원] 실제 결제 없이 그램펫 PRO(다둥이 무제한·체중 그래프·광고 제거)를 바로 켜서 체험하시겠어요?')) return { success: true, isPro: true, reason: 'purchased' };
    return { success: false, isPro: false, reason: 'store_unavailable' };
  }
  try {
    const initRes = await initRevenueCat();
    if (!initRes.configured) {
      return { success: false, isPro: false, reason: 'store_unavailable' };
    }
    const purchases = globalThis.Capacitor.Plugins.Purchases;
    if (typeof purchases.getOfferings !== 'function' || typeof purchases.purchasePackage !== 'function') {
      return { success: false, isPro: false, reason: 'store_unavailable' };
    }
    const offerings = await purchases.getOfferings();
    const current = offerings?.current;
    const pkg = current?.monthly || current?.availablePackages?.[0];
    if (!pkg) {
      return { success: false, isPro: false, reason: 'offering_unavailable' };
    }
    const purchaseResult = await purchases.purchasePackage({ aPackage: pkg });
    const isPro = extractActiveProEntitlement(purchaseResult);
    return {
      success: isPro,
      isPro,
      reason: isPro ? 'purchased' : 'entitlement_inactive'
    };
  } catch (err) {
    const cancelled = Boolean(err?.userCancelled || err?.code === '1' || err?.code === 'PURCHASE_CANCELLED');
    return { success: false, isPro: false, reason: cancelled ? 'cancelled' : 'purchase_failed' };
  }
}

export async function restoreProPurchases() {
  if (!hasCapacitorIAP()) {
    return { success: false, isPro: false, reason: 'store_unavailable' };
  }
  try {
    const initRes = await initRevenueCat();
    if (!initRes.configured) {
      return { success: false, isPro: false, reason: 'store_unavailable' };
    }
    const purchases = globalThis.Capacitor.Plugins.Purchases;
    if (typeof purchases.restorePurchases !== 'function') {
      return { success: false, isPro: false, reason: 'store_unavailable' };
    }
    const restored = await purchases.restorePurchases();
    const isPro = extractActiveProEntitlement(restored);
    return {
      success: isPro,
      isPro,
      reason: isPro ? 'restored' : 'no_active_subscription'
    };
  } catch {
    return { success: false, isPro: false, reason: 'restore_failed' };
  }
}

export async function syncNativeBannerAd(isPro) {
  if (!hasCapacitorNativeAds()) return;
  try {
    const adMob = globalThis.Capacitor.Plugins.AdMob;
    if (isPro) {
      if (typeof adMob.hideBanner === 'function') await adMob.hideBanner();
      return;
    }
    const adId = resolveAdUnit('banner');
    if (!adId) return;
    const ready = await initAdMobWithConsent();
    if (!ready) return;
    if (typeof adMob.showBanner === 'function') {
      await adMob.showBanner({ adId, position: 'BOTTOM_CENTER', margin: 56 });
    }
  } catch {
    // Ignore native ad bridge errors cleanly
  }
}
