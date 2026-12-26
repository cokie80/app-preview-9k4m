/**
 * 기종별(iOS / Android) AdMob 슬롯 분리, 광고 ID 유효성 가드, 싱글톤 UMP 동의·iOS ATT 추적 요청 및 배너 순서 보장
 */

export const DEFAULT_ADMOB_UNITS = {
  ios: {
    appId: '',
    bannerAdId: '',
    rewardedAdId: ''
  },
  android: {
    appId: '',
    bannerAdId: '',
    rewardedAdId: ''
  }
};

const GOOGLE_SAMPLE_PUBLISHER = '3940256099942544';
const VALID_ADMOB_UNIT_RE = /^ca-app-pub-(\d{16})\/(\d{10})$/;

let adMobInitialized = false;
let adMobInitPromise = null;

export function getCapacitorPlatform() {
  const cap = typeof globalThis !== 'undefined' ? globalThis.Capacitor : null;
  if (!cap?.isNativePlatform?.()) return 'web';
  const platform = cap.getPlatform?.() || '';
  return platform === 'ios' ? 'ios' : 'android';
}

export function isValidAdUnitId(adUnitId) {
  if (typeof adUnitId !== 'string') return false;
  const match = VALID_ADMOB_UNIT_RE.exec(adUnitId.trim());
  if (!match) return false;
  const [, publisherId, slotId] = match;
  if (publisherId === GOOGLE_SAMPLE_PUBLISHER) return false;
  if (/^0+$/.test(publisherId) || /^0+$/.test(slotId)) return false;
  return true;
}

export function getPlatformAdUnits(platform = getCapacitorPlatform()) {
  const custom = typeof globalThis !== 'undefined' ? globalThis.__GUSULPASS_ADMOB_UNITS__ : null;
  const source = custom && typeof custom === 'object' ? custom : DEFAULT_ADMOB_UNITS;
  return source[platform === 'ios' ? 'ios' : 'android'] || DEFAULT_ADMOB_UNITS.android;
}

export async function initializeAdMobWithConsent() {
  const cap = typeof globalThis !== 'undefined' ? globalThis.Capacitor : null;
  const adMob = cap?.Plugins?.AdMob;
  if (!cap?.isNativePlatform?.() || !adMob) {
    return { ready: false, reason: 'AD_PLUGIN_UNAVAILABLE' };
  }
  if (adMobInitialized) return { ready: true };
  if (adMobInitPromise) return adMobInitPromise;

  adMobInitPromise = (async () => {
    try {
      if (typeof adMob.requestConsentInfo === 'function') {
        const consentInfo = await adMob.requestConsentInfo();
        if (consentInfo?.isConsentFormAvailable && (consentInfo.status === 'REQUIRED' || consentInfo.status === 1) && typeof adMob.showConsentForm === 'function') {
          await adMob.showConsentForm();
        }
      }
      if (getCapacitorPlatform() === 'ios' && typeof adMob.requestTrackingAuthorization === 'function') {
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
      adMobInitialized = true;
      return { ready: true };
    } catch (err) {
      return { ready: false, reason: err?.message || '광고 모듈 초기화에 실패했습니다.' };
    } finally {
      adMobInitPromise = null;
    }
  })();

  return adMobInitPromise;
}

export async function syncNativeBannerAd(isPro) {
  const cap = typeof globalThis !== 'undefined' ? globalThis.Capacitor : null;
  const adMob = cap?.Plugins?.AdMob;
  if (!cap?.isNativePlatform?.() || !adMob) return false;
  try {
    if (isPro) {
      if (typeof adMob.hideBanner === 'function') await adMob.hideBanner();
      return true;
    }
    const units = getPlatformAdUnits();
    if (!isValidAdUnitId(units?.bannerAdId)) return false;
    const initRes = await initializeAdMobWithConsent();
    if (!initRes.ready) return false;
    if (typeof adMob.showBanner === 'function') {
      await adMob.showBanner({ adId: units.bannerAdId, position: 'BOTTOM_CENTER' });
    }
    return true;
  } catch {
    return false;
  }
}

export async function showNativeRewardedAd() {
  const cap = typeof globalThis !== 'undefined' ? globalThis.Capacitor : null;
  const adMob = cap?.Plugins?.AdMob;
  if (!cap?.isNativePlatform?.() || !adMob || typeof adMob.showRewardVideoAd !== 'function') {
    if (!cap?.isNativePlatform?.() && typeof window !== 'undefined' && window.confirm('[지인 테스트 모드 · 무료] 광고 시청 완료로 처리하고 오늘 모의면접 +2회 & 48문항 전체를 바로 열어볼까요?')) return { rewarded: true, source: 'beta_test' };
    return {
      rewarded: false,
      code: 'AD_UNAVAILABLE',
      message: '보상형 광고는 App Store · Google Play 정식 앱 환경에서 네트워크 연결 시 시청할 수 있습니다.'
    };
  }
  const units = getPlatformAdUnits();
  if (!isValidAdUnitId(units?.rewardedAdId)) {
    return {
      rewarded: false,
      code: 'INVALID_AD_UNIT',
      message: '현재 광고 단위가 준비 중입니다. 잠시 후 다시 시도하거나 PRO 이용권을 확인해 주세요.'
    };
  }
  const initRes = await initializeAdMobWithConsent();
  if (!initRes.ready) {
    return {
      rewarded: false,
      code: 'AD_INIT_FAILED',
      message: '광고 모듈을 불러오지 못했습니다. 네트워크 상태를 확인한 뒤 다시 시도해 주세요.'
    };
  }
  try {
    await adMob.prepareRewardVideoAd({ adId: units.rewardedAdId });
    const reward = await adMob.showRewardVideoAd();
    if (!reward) {
      return { rewarded: false, code: 'AD_NOT_COMPLETED', message: '광고 시청이 완료되지 않아 보상이 지급되지 않았습니다.' };
    }
    return { rewarded: true, source: 'capacitor_admob' };
  } catch {
    return { rewarded: false, code: 'AD_LOAD_FAILED', message: '준비된 광고가 없거나 네트워크 연결이 불안정합니다. 잠시 후 다시 시도해 주세요.' };
  }
}
