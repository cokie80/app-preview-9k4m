/**
 * 수익화 설정 및 네이티브(Capacitor RevenueCat / AdMob) 정식 스토어 연동 모듈
 */

const GOOGLE_SAMPLE_PUB_ID = '3940256099942544';
const STORE_ONLY_SUB_ERROR = '앱스토어·구글플레이 정식 앱 환경에서만 구독 결제를 진행할 수 있습니다.';

export const AD_CONFIG = {
  revenueCat: {
    iosApiKey: '',
    androidApiKey: '',
    entitlementId: 'pro'
  },
  admob: {
    ios: {
      appId: '',
      bannerId: '',
      rewardedId: ''
    },
    android: {
      appId: '',
      bannerId: '',
      rewardedId: ''
    }
  },
  proPlan: {
    productId: 'kr.namneunbaedal.pro.monthly',
    priceMonthly: 2900,
    freeMenuLimit: 3,
    rewardBonusSlots: 2
  },
  publicResources: [
    {
      id: 'gov_cardsales',
      tag: '여신금융협회 공식',
      title: '가맹점 매출·우대수수료 통합조회',
      desc: '내 매장의 영세·중소 신용카드 우대수수료율 등급과 카드사별 정산 입금 내역을 공식 확인합니다.',
      cta: '여신금융협회 바로가기',
      url: 'https://www.cardsales.or.kr'
    },
    {
      id: 'gov_hometax',
      tag: '국세청 공식',
      title: '국세청 홈택스 세무·세금계산서 조회',
      desc: '음식점 의제매입세액공제 신고 및 배달 플랫폼 발행 전자세금계산서 매입 내역을 조회합니다.',
      cta: '국세청 홈택스 바로가기',
      url: 'https://www.hometax.go.kr'
    },
    {
      id: 'gov_sbiz',
      tag: '소상공인 공식',
      title: '소상공인마당 정책자금·지원사업',
      desc: '소상공인 배달·택배비 지원사업, 경영안정자금 및 중소벤처기업부 지원 공고를 확인합니다.',
      cta: '소상공인마당 바로가기',
      url: 'https://www.sbiz.or.kr'
    }
  ]
};

export function isConfiguredAdUnit(id) {
  if (typeof id !== 'string') return false;
  const trimmed = id.trim();
  if (!/^ca-app-pub-\d{16}\/\d{10}$/.test(trimmed)) return false;
  if (trimmed.includes(GOOGLE_SAMPLE_PUB_ID)) return false;
  if (trimmed.includes('0000000000')) return false;
  return true;
}

function getHost() {
  if (typeof window !== 'undefined' && window?.Capacitor) return window;
  return typeof globalThis !== 'undefined' ? globalThis : {};
}

let admobInitialized = false;
let admobInitPromise = null;

export function resetAdMobRuntimeForTests() {
  admobInitialized = false;
  admobInitPromise = null;
}

export function getCapacitorPlatform() {
  const cap = getHost()?.Capacitor;
  if (!cap) return 'web';
  const p = cap.getPlatform?.();
  if (p === 'ios' || p === 'android') return p;
  return 'web';
}

export function isCapacitorNative() {
  const cap = getHost()?.Capacitor;
  return Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
}

export function getSlotStatus(state) {
  const used = state.menus.length;
  const isPro = Boolean(state.monetization?.isPro);
  const baseLimit = AD_CONFIG.proPlan.freeMenuLimit;
  const bonusSlots = Number(state.monetization?.bonusSlots) || 0;
  const totalLimit = isPro ? Infinity : baseLimit + bonusSlots;

  return {
    used,
    isPro,
    baseLimit,
    bonusSlots,
    totalLimit,
    canAdd: isPro || used < totalLimit,
    remaining: isPro ? Infinity : Math.max(0, totalLimit - used)
  };
}

function hasActiveProEntitlement(res) {
  const info = res?.customerInfo ?? res;
  return Boolean(info?.entitlements?.active?.[AD_CONFIG.revenueCat.entitlementId]);
}

export async function ensureAdMobInitialized() {
  if (!isCapacitorNative()) return false;
  const admob = getHost()?.Capacitor?.Plugins?.AdMob;
  if (!admob) return false;
  if (admobInitialized) return true;
  if (admobInitPromise) return admobInitPromise;

  const platform = getCapacitorPlatform();
  admobInitPromise = (async () => {
    try {
      const consentInfo = await admob.requestConsentInfo?.();
      if (
        consentInfo?.isConsentFormAvailable &&
        (consentInfo.status === 'REQUIRED' || consentInfo.status === 1)
      ) {
        await admob.showConsentForm?.();
      }
      if (platform === 'ios' && typeof admob.requestTrackingAuthorization === 'function') {
        let status = 'notDetermined';
        if (typeof admob.trackingAuthorizationStatus === 'function') {
          const res = await admob.trackingAuthorizationStatus();
          status = res?.status || status;
        }
        if (status === 'notDetermined') {
          await admob.requestTrackingAuthorization();
        }
      }
      await admob.initialize?.({ initializeForTesting: false });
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

export async function initMonetization(state) {
  const platform = getCapacitorPlatform();
  let synced = false;
  let isPro = Boolean(state?.monetization?.isPro);

  const purchases = getHost()?.Capacitor?.Plugins?.Purchases || null;
  if (purchases) {
    try {
      const apiKey =
        platform === 'ios' ? AD_CONFIG.revenueCat.iosApiKey : AD_CONFIG.revenueCat.androidApiKey;
      if (apiKey) {
        await purchases.configure?.({ apiKey });
      }
      if (typeof purchases.getCustomerInfo === 'function') {
        const infoRes = await purchases.getCustomerInfo();
        const info = infoRes?.customerInfo ?? infoRes;
        if (info?.entitlements?.active) {
          isPro = Boolean(info.entitlements.active[AD_CONFIG.revenueCat.entitlementId]);
          if (state?.monetization) state.monetization.isPro = isPro;
          synced = true;
        }
      }
    } catch {
      // 스토어 초기화 전 또는 API 키 미입력 환경 보호
    }
  }

  // PRO 구독 회원은 광고가 노출되지 않으므로 UMP 동의 창 및 iOS ATT 추적 창을 띄우지 않음 (신-6 해결)
  if (!isPro) {
    await ensureAdMobInitialized();
  }

  return { synced, isPro };
}

export async function triggerNativeBanner(show) {
  if (!isCapacitorNative()) return false;
  const admob = getHost()?.Capacitor?.Plugins?.AdMob;
  if (!admob) return false;
  const platform = getCapacitorPlatform();
  const adId = platform === 'ios' ? AD_CONFIG.admob.ios.bannerId : AD_CONFIG.admob.android.bannerId;

  try {
    if (show) {
      if (!isConfiguredAdUnit(adId)) return false;
      const ready = await ensureAdMobInitialized();
      if (!ready) return false;
      await admob.showBanner?.({ adId, position: 'BOTTOM_CENTER' });
    } else {
      await admob.hideBanner?.();
    }
    return true;
  } catch {
    return false;
  }
}

export async function runNativeRewardedAd() {
  if (!isCapacitorNative()) {
    if (typeof window !== 'undefined' && window.confirm('[지인 테스트 모드 · 무료] 광고 시청을 완료한 것으로 처리하고 메뉴 슬롯 +2칸을 바로 열어볼까요?')) return { rewarded: true };
    return { rewarded: false };
  }
  const admob = getHost()?.Capacitor?.Plugins?.AdMob;
  if (!admob?.prepareRewardVideoAd || !admob?.showRewardVideoAd) {
    return { rewarded: false };
  }
  const platform = getCapacitorPlatform();
  const adId =
    platform === 'ios' ? AD_CONFIG.admob.ios.rewardedId : AD_CONFIG.admob.android.rewardedId;
  if (!isConfiguredAdUnit(adId)) return { rewarded: false };
  const ready = await ensureAdMobInitialized();
  if (!ready) return { rewarded: false };

  try {
    await admob.prepareRewardVideoAd({ adId });
    const reward = await admob.showRewardVideoAd();
    const valid = Boolean(reward && (typeof reward.amount !== 'number' || reward.amount > 0));
    return { rewarded: valid };
  } catch {
    return { rewarded: false };
  }
}

export async function requestProSubscription() {
  if (!isCapacitorNative()) {
    if (typeof window !== 'undefined' && window.confirm('[지인 테스트 모드 · 결제 0원] 실제 요금 청구 없이 남는배달 PRO 전체 기능을 바로 활성화해 체험하시겠어요?')) return { success: true, isPro: true };
    return { success: false, error: STORE_ONLY_SUB_ERROR };
  }
  const purchases = getHost()?.Capacitor?.Plugins?.Purchases;
  if (!purchases) {
    return { success: false, error: STORE_ONLY_SUB_ERROR };
  }

  try {
    let purchaseRes = null;
    if (typeof purchases.getOfferings === 'function' && typeof purchases.purchasePackage === 'function') {
      const offerings = await purchases.getOfferings();
      const pkg = offerings?.current?.availablePackages?.[0];
      if (pkg) purchaseRes = await purchases.purchasePackage({ aPackage: pkg });
    }
    if (!purchaseRes && typeof purchases.purchaseProduct === 'function') {
      purchaseRes = await purchases.purchaseProduct({
        productIdentifier: AD_CONFIG.proPlan.productId
      });
    }
    if (!purchaseRes) {
      return { success: false, error: '스토어 구독 상품을 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.' };
    }
    if (!hasActiveProEntitlement(purchaseRes)) {
      return { success: false, error: '구독 권한 활성화가 확인되지 않았습니다.' };
    }
    return { success: true, isPro: true };
  } catch (err) {
    if (err?.userCancelled) {
      return { success: false, error: '구독 결제가 취소되었습니다.' };
    }
    return { success: false, error: err?.message || '결제 처리에 실패했습니다.' };
  }
}

export async function restoreProPurchases() {
  if (!isCapacitorNative()) {
    return {
      success: false,
      isPro: false,
      message: '앱스토어·구글플레이 정식 앱 환경에서만 구매 내역을 복원할 수 있습니다.'
    };
  }
  const purchases = getHost()?.Capacitor?.Plugins?.Purchases;
  if (!purchases?.restorePurchases) {
    return {
      success: false,
      isPro: false,
      message: '앱스토어·구글플레이 정식 앱 환경에서만 구매 내역을 복원할 수 있습니다.'
    };
  }

  try {
    const res = await purchases.restorePurchases();
    const active = hasActiveProEntitlement(res);
    return {
      success: active,
      isPro: active,
      synced: true,
      message: active
        ? 'PRO 구독 내역이 정상적으로 복원되었습니다.'
        : '복원 가능한 활성 PRO 구독 내역이 없습니다.'
    };
  } catch {
    return {
      success: false,
      isPro: false,
      message: '구매 내역 복원 중 오류가 발생했습니다. 스토어 계정 상태를 확인해 주세요.'
    };
  }
}
