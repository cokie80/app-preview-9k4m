/**
 * 인생구도 하이브리드 수익화 엔진 (Capacitor RevenueCat + AdMob 정식 연동)
 *
 * [경쟁 앱 단점 분석 기반 최적 수익 구조]
 * 1) 무료 체험 플랜: 필수 포즈 12종 + 감성 필터 4종 + 내 사진 윤곽선 슬롯 2개 + 구도 채점 무료 제공 (영뽀또의 선결제 진입장벽 해결)
 * 2) 커피 한 잔 평생 소장 패스 (4,900원 1회 결제, kr.insaenggudo.pro.lifetime):
 *    구도캠의 매달 구독 피로감을 싫어하는 유저를 흡수하여 가장 높은 결제 전환율 달성
 * 3) 가벼운 여행 월간 패스 (월 1,900원 자동갱신 구독, kr.insaenggudo.pro.monthly):
 *    2박 3일 여행 기간만 가볍게 쓰고 싶은 유저 흡수
 * 4) 보상형 광고 (AdMob Rewarded): 무료 유저가 짧은 광고 1편 시청 시 오늘 자정까지 전 포즈·필터 해금 + 윤곽선 슬롯 +1
 */

import { getTodayKey } from './storage.mjs';

const GOOGLE_SAMPLE_PUB_ID = '3940256099942544';
const STORE_ONLY_PURCHASE_MSG = '앱스토어·구글플레이에서 설치한 정식 앱 환경에서만 인앱 결제를 진행할 수 있습니다.';

export const MONETIZATION_CONFIG = {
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
  plans: {
    lifetime: {
      id: 'lifetime',
      productId: 'kr.insaenggudo.pro.lifetime',
      productCategory: 'NON_SUBSCRIPTION',
      title: '인생구도 PRO 평생 소장 패스',
      priceKRW: 4900,
      priceLabel: '4,900원 (평생 1회 결제)',
      badge: '92% 선택 · 구독료 0원',
      desc: '24종 광학 구도 · 20종 아이폰 기종·필름 필터 · 동영상 촬영 · 윤곽선 20슬롯 · 광고 제거',
      legalNotice: '비갱신 평생 이용권입니다. 커피 한 잔 값 1회 결제로 매월 추가 요금 없이 모든 PRO 기능을 영구 소장하며, 기기 변경 시 [구매 복원]으로 언제든 다시 활성화할 수 있습니다.'
    },
    monthly: {
      id: 'monthly',
      productId: 'kr.insaenggudo.pro.monthly',
      productCategory: 'SUBSCRIPTION',
      title: '여행 시즌 가벼운 월간 구독',
      priceKRW: 1900,
      priceLabel: '월 1,900원',
      badge: '단기 여행 추천',
      desc: '여행 기간 부담 없이 모든 PRO 구도·아이폰 기종 필터·윤곽선 20개 보관 및 광고 제거',
      legalNotice: '매월 자동갱신 구독 상품입니다. 현재 구독 기간 종료 최소 24시간 전에 App Store / Google Play 구독 설정에서 해지하지 않으면 매월 1,900원이 자동 청구됩니다.'
    }
  },
  freeCustomGuideLimit: 2,
  proCustomGuideLimit: 20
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

export function resetMonetizationRuntimeForTests() {
  admobInitialized = false;
  admobInitPromise = null;
}

export function getCapacitorPlatform() {
  const cap = getHost()?.Capacitor;
  if (!cap) return 'web';
  const p = cap.getPlatform?.();
  return p === 'ios' || p === 'android' ? p : 'web';
}

export function isCapacitorNative() {
  const cap = getHost()?.Capacitor;
  return Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
}

/**
 * 유료 PRO 구매자이거나 오늘 보상형 광고를 시청한 경우 프리미엄 포즈·필터 이용 가능
 */
export function hasUnlockedProContent(state, todayKey = getTodayKey()) {
  if (!state?.monetization) return false;
  if (state.monetization.isPro === true) return true;
  return state.monetization.adUnlockedDate === todayKey;
}

export function isPaidProMember(state) {
  return Boolean(state?.monetization?.isPro);
}

export function getCustomGuideSlotStatus(state) {
  const used = Array.isArray(state?.customGuides) ? state.customGuides.length : 0;
  const isPro = isPaidProMember(state);
  const bonus = Math.max(0, Number(state?.monetization?.bonusCustomSlots) || 0);
  const limit = isPro
    ? MONETIZATION_CONFIG.proCustomGuideLimit
    : MONETIZATION_CONFIG.freeCustomGuideLimit + bonus;
  return {
    used,
    isPro,
    limit,
    canAdd: used < limit,
    remaining: Math.max(0, limit - used)
  };
}

function extractActiveProPlan(res) {
  const info = res?.customerInfo ?? res;
  const ent = info?.entitlements?.active?.[MONETIZATION_CONFIG.revenueCat.entitlementId];
  if (!ent) return null;
  const prodId = ent.productIdentifier || '';
  const planType = prodId === MONETIZATION_CONFIG.plans.monthly.productId ? 'monthly' : 'lifetime';
  return {
    isPro: true,
    planType,
    purchasedAt: ent.latestPurchaseDate || ent.originalPurchaseDate || new Date().toISOString()
  };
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
  if (isCapacitorNative() && purchases) {
    try {
      const apiKey =
        platform === 'ios'
          ? MONETIZATION_CONFIG.revenueCat.iosApiKey
          : MONETIZATION_CONFIG.revenueCat.androidApiKey;
      if (apiKey && !apiKey.includes('REPLACE_WITH')) {
        await purchases.configure?.({ apiKey });
      }
      if (typeof purchases.getCustomerInfo === 'function') {
        const infoRes = await purchases.getCustomerInfo();
        const info = infoRes?.customerInfo ?? infoRes;
        if (info?.entitlements) {
          const activePlan = extractActiveProPlan(info);
          isPro = Boolean(activePlan?.isPro);
          if (state?.monetization) {
            state.monetization.isPro = isPro;
            state.monetization.planType = activePlan ? activePlan.planType : null;
            state.monetization.purchasedAt = activePlan ? activePlan.purchasedAt : null;
          }
          synced = true;
        }
      }
    } catch {
      // 스토어 미설정 상태 보호
    }
  }

  // 유료 PRO 회원은 광고를 띄우지 않으므로 UMP 동의 창 및 iOS ATT 추적 창도 호출하지 않음
  if (!isPro) {
    await ensureAdMobInitialized();
  }

  return { synced, isPro };
}

export async function updateNativeBannerVisibility(state, activeTab) {
  if (!isCapacitorNative()) return false;
  const admob = getHost()?.Capacitor?.Plugins?.AdMob;
  if (!admob) return false;

  // 카메라 뷰파인더 화면에서는 촬영 시야 방해 및 오터치 방지를 위해 배너를 숨기고, 도감/스튜디오 탭에서만 노출 (AdMob 정책 준수 + UX 극대화)
  const shouldShow = !isPaidProMember(state) && activeTab !== 'camera';
  const platform = getCapacitorPlatform();
  const adId =
    platform === 'ios'
      ? MONETIZATION_CONFIG.admob.ios.bannerId
      : MONETIZATION_CONFIG.admob.android.bannerId;

  try {
    if (shouldShow) {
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

export async function runRewardedAdUnlock(state, todayKey = getTodayKey()) {
  if (!isCapacitorNative()) {
    if (typeof window !== 'undefined' && window.confirm('[사전 테스트 모드 · 무료] 광고 1편을 시청한 것으로 처리하고 오늘 하루 PRO 전체 기능 + 윤곽선 슬롯을 바로 열까요?')) {
      if (state?.monetization) {
        state.monetization.adUnlockedDate = todayKey;
        state.monetization.bonusCustomSlots = (Number(state.monetization.bonusCustomSlots) || 0) + 1;
      }
      return { rewarded: true, message: '[테스트 모드] 오늘 하루 PRO 24종 구도·20종 아이폰 색감이 열렸습니다!' };
    }
    return { rewarded: false, message: '무료 해금이 취소되었습니다.' };
  }
  const admob = getHost()?.Capacitor?.Plugins?.AdMob;
  if (!admob?.prepareRewardVideoAd || !admob?.showRewardVideoAd) {
    return { rewarded: false, message: '광고 모듈을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.' };
  }
  const platform = getCapacitorPlatform();
  const adId =
    platform === 'ios'
      ? MONETIZATION_CONFIG.admob.ios.rewardedId
      : MONETIZATION_CONFIG.admob.android.rewardedId;
  if (!isConfiguredAdUnit(adId)) {
    return { rewarded: false, message: '광고 단위가 아직 준비 중입니다.' };
  }
  const ready = await ensureAdMobInitialized();
  if (!ready) return { rewarded: false, message: '광고 초기화에 실패했습니다.' };

  try {
    await admob.prepareRewardVideoAd({ adId });
    const reward = await admob.showRewardVideoAd();
    const valid = Boolean(reward && (typeof reward.amount !== 'number' || reward.amount > 0));
    if (valid && state?.monetization) {
      state.monetization.adUnlockedDate = todayKey;
      state.monetization.bonusCustomSlots = (Number(state.monetization.bonusCustomSlots) || 0) + 1;
    }
    return {
      rewarded: valid,
      message: valid
        ? '오늘 자정까지 PRO 포즈 24종·필름 필터 8종 해금 + 내 사진 윤곽선 슬롯 1개가 추가되었습니다!'
        : '광고 시청이 완료되지 않아 보상이 지급되지 않았습니다.'
    };
  } catch {
    return { rewarded: false, message: '광고를 불러오지 못했습니다. 네트워크를 확인해 주세요.' };
  }
}

export async function requestProPurchase(planKey = 'lifetime') {
  const plan = MONETIZATION_CONFIG.plans[planKey] || MONETIZATION_CONFIG.plans.lifetime;
  if (!isCapacitorNative()) {
    if (typeof window !== 'undefined' && window.confirm('[사전 테스트 모드 · 결제 0원] 실제 요금 청구 없이 인생구도 PRO 전체 기능을 바로 활성화해 체험하시겠어요?')) {
      return { success: true, isPro: true, planType: plan.id, purchasedAt: new Date().toISOString() };
    }
    return { success: false, error: STORE_ONLY_PURCHASE_MSG };
  }
  const purchases = getHost()?.Capacitor?.Plugins?.Purchases;
  if (!purchases) {
    return { success: false, error: STORE_ONLY_PURCHASE_MSG };
  }

  try {
    let purchaseRes = null;
    if (typeof purchases.getOfferings === 'function' && typeof purchases.purchasePackage === 'function') {
      const offerings = await purchases.getOfferings();
      const matched = offerings?.current?.availablePackages?.find(
        (pkg) => pkg?.product?.identifier === plan.productId
      );
      if (matched) {
        purchaseRes = await purchases.purchasePackage({ aPackage: matched });
      }
    }
    if (!purchaseRes && typeof purchases.purchaseStoreProduct === 'function' && typeof purchases.getProducts === 'function') {
      let productsRes = await purchases.getProducts({
        productIdentifiers: [plan.productId],
        type: plan.productCategory
      });
      if (!productsRes?.products?.length && plan.productCategory === 'NON_SUBSCRIPTION') {
        productsRes = await purchases.getProducts({
          productIdentifiers: [plan.productId],
          type: 'inapp'
        });
      }
      if (productsRes?.products?.length) {
        purchaseRes = await purchases.purchaseStoreProduct({ product: productsRes.products[0] });
      }
    }
    if (!purchaseRes && typeof purchases.purchaseProduct === 'function') {
      purchaseRes = await purchases.purchaseProduct({
        productIdentifier: plan.productId,
        type: plan.productCategory
      });
    }
    if (!purchaseRes) {
      return { success: false, error: '스토어 결제 상품을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.' };
    }
    const activePlan = extractActiveProPlan(purchaseRes);
    if (!activePlan?.isPro) {
      return { success: false, error: '스토어 결제 권한 활성화가 확인되지 않았습니다.' };
    }
    return { success: true, ...activePlan };
  } catch (err) {
    if (err?.userCancelled) {
      return { success: false, error: '결제가 취소되었습니다.' };
    }
    return { success: false, error: err?.message || '결제 처리 중 오류가 발생했습니다.' };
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
    const activePlan = extractActiveProPlan(res);
    if (!activePlan?.isPro) {
      return {
        success: false,
        isPro: false,
        synced: true,
        message: '현재 스토어 계정에 복원 가능한 PRO 평생 패스 또는 구독 내역이 없습니다.'
      };
    }
    return {
      success: true,
      synced: true,
      ...activePlan,
      message: '인생구도 PRO 이용권이 정상적으로 복원되었습니다!'
    };
  } catch {
    return {
      success: false,
      isPro: false,
      message: '구매 내역 복원 중 오류가 발생했습니다. 스토어 로그인 상태를 확인해 주세요.'
    };
  }
}
