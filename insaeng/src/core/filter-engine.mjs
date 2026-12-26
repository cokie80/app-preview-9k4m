/**
 * 비파괴(Non-Destructive) 아이폰 기종 색감 · 감성 필름 · 실시간 노출(EV) 엔진
 * - 사진 촬영, 실시간 프리뷰, 동영상(Canvas 스트림) 녹화 3곳에서 동일하게 작동합니다.
 */

import { clamp } from './composition-engine.mjs';
import { FILTERS_DB, getFilterById } from '../data/filters-db.mjs';

/**
 * 노출 보정값(EV: -1.5 ~ +1.5)을 밝기 배율(multiplier)로 변환
 */
export function evToBrightnessMultiplier(evOffset = 0) {
  const safeEv = clamp(evOffset, -1.5, 1.5);
  return Number(Math.pow(2, safeEv * 0.42).toFixed(3));
}

/**
 * 실시간 카메라 비디오 및 동영상 녹화 캔버스에 GPU 가속으로 즉시 적용할 CSS filter 문자열 반환
 */
export function getPreviewCssFilter(filterId, intensityPct = 100, evOffset = 0) {
  const preset = getFilterById(filterId);
  const evMul = evToBrightnessMultiplier(evOffset);
  const ratio = !preset || preset.id === 'original' ? 0 : clamp(intensityPct, 0, 100) / 100;

  if (ratio <= 0 && Math.abs(evOffset) < 0.03) return 'none';

  const lerp = (neutral, target) => Number((neutral + (target - neutral) * ratio).toFixed(3));
  const finalBrightness = Number((lerp(1, preset?.css?.brightness ?? 1) * evMul).toFixed(3));
  const parts = [
    `brightness(${finalBrightness})`,
    `contrast(${lerp(1, preset?.css?.contrast ?? 1)})`,
    `saturate(${lerp(1, preset?.css?.saturate ?? 1)})`
  ];
  if (preset?.css?.sepia && ratio > 0) parts.push(`sepia(${lerp(0, preset.css.sepia)})`);
  if (preset?.css?.hueRotate && ratio > 0) parts.push(`hue-rotate(${Math.round(preset.css.hueRotate * ratio)}deg)`);
  return parts.join(' ');
}

/**
 * 원본 RGBA 픽셀 버퍼에 아이폰 기종 색감 + 노출(EV) + 필름 그레인 + 비네팅을 적용한 새 버퍼 반환
 * (원본 버퍼는 절대 변형하지 않음 - 비파괴 보정 보장)
 */
export function applyFilmFilterToRgba({
  sourceRgba,
  width,
  height,
  filterId = 'original',
  intensityPct = 100,
  evOffset = 0
}) {
  if (!sourceRgba || !width || !height || sourceRgba.length !== width * height * 4) {
    throw new Error('필터 적용을 위한 유효한 원본 RGBA 버퍼가 아닙니다.');
  }

  const preset = getFilterById(filterId);
  const out = new Uint8ClampedArray(sourceRgba.length);
  const mix = !preset || preset.id === 'original' ? 0 : clamp(intensityPct, 0, 100) / 100;
  const evMul = evToBrightnessMultiplier(evOffset);

  if (mix <= 0 && Math.abs(evOffset) < 0.03) {
    out.set(sourceRgba);
    return out;
  }

  const {
    rGain = 1,
    gGain = 1,
    bGain = 1,
    contrast = 0,
    brightnessOffset = 0,
    saturation = 1,
    liftShadow = 0,
    vignette = 0,
    grain = 0
  } = preset?.pixel || {};

  const cx = width / 2;
  const cy = height / 2;
  const maxDist = Math.sqrt(cx * cx + cy * cy) || 1;
  const contrastFactor = (259 * (contrast + 255)) / (255 * (259 - contrast));

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const or = sourceRgba[idx] * evMul;
      const og = sourceRgba[idx + 1] * evMul;
      const ob = sourceRgba[idx + 2] * evMul;
      const oa = sourceRgba[idx + 3];

      if (mix <= 0) {
        out[idx] = clamp(Math.round(or), 0, 255);
        out[idx + 1] = clamp(Math.round(og), 0, 255);
        out[idx + 2] = clamp(Math.round(ob), 0, 255);
        out[idx + 3] = oa;
        continue;
      }

      // 1) RGB 채널 밸런스 및 밝기 오프셋
      let r = or * rGain + brightnessOffset;
      let g = og * gGain + brightnessOffset;
      let b = ob * bGain + brightnessOffset;

      // 2) 대비 및 필름 암부 페이드(Lift Shadow)
      r = contrastFactor * (r - 128) + 128 + liftShadow;
      g = contrastFactor * (g - 128) + 128 + liftShadow;
      b = contrastFactor * (b - 128) + 128 + liftShadow;

      // 3) 채도 조절
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * saturation;
      g = lum + (g - lum) * saturation;
      b = lum + (b - lum) * saturation;

      // 4) 주변부 소프트 비네팅
      if (vignette > 0) {
        const dx = x - cx;
        const dy = y - cy;
        const normDist = Math.sqrt(dx * dx + dy * dy) / maxDist;
        const vigGain = 1 - vignette * Math.pow(normDist, 2.2);
        r *= vigGain;
        g *= vigGain;
        b *= vigGain;
      }

      // 5) 결정론적 미세 필름 그레인 (테스트 일관성 및 자연스러운 필름 질감)
      if (grain > 0) {
        const hash = ((x * 73856093) ^ (y * 19349663)) & 255;
        const noise = ((hash / 255) - 0.5) * grain * 1.6;
        r += noise;
        g += noise;
        b += noise;
      }

      out[idx] = clamp(Math.round(or + (r - or) * mix), 0, 255);
      out[idx + 1] = clamp(Math.round(og + (g - og) * mix), 0, 255);
      out[idx + 2] = clamp(Math.round(ob + (b - ob) * mix), 0, 255);
      out[idx + 3] = oa;
    }
  }

  return out;
}

export { FILTERS_DB };
