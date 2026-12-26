/**
 * 내 갤러리 참고 사진(인스타/핀터레스트 캡처 등)을 카메라 오버레이용 투명 윤곽선(실루엣)으로
 * 즉시 변환하는 순수 Sobel 에지 추출 엔진 (외부 API 전송 0%, 100% 기기 로컬 연산)
 */

import { clamp } from './composition-engine.mjs';

export const GUIDE_LINE_COLORS = {
  mint: { r: 52, g: 211, b: 153, label: '네온 민트 (야외/카페 추천)' },
  white: { r: 255, g: 255, b: 255, label: '퓨어 화이트 (어두운 실내)' },
  amber: { r: 251, g: 191, b: 36, label: '선셋 앰버 (역광/바다)' },
  coral: { r: 251, g: 113, b: 133, label: '코랄 핑크 (밝은 배경)' }
};

/**
 * RGBA 픽셀 버퍼에서 Sobel 윤곽선을 추출해 투명 배경 + 컬러 실루엣 RGBA 버퍼를 생성
 * @param {object} params
 * @param {Uint8ClampedArray} params.rgbaData 원본 이미지 RGBA 배열
 * @param {number} params.width 가로 픽셀 수
 * @param {number} params.height 세로 픽셀 수
 * @param {number} [params.sensitivity=55] 민감도 (10~95, 높을수록 세밀한 선까지 표시)
 * @param {string} [params.colorKey='mint'] 가이드선 색상 키
 */
export function extractSilhouetteRgba({
  rgbaData,
  width,
  height,
  sensitivity = 55,
  colorKey = 'mint'
}) {
  if (!rgbaData || width < 4 || height < 4 || rgbaData.length !== width * height * 4) {
    throw new Error('윤곽선 추출을 위한 유효한 이미지 버퍼(width, height, rgbaData)가 아닙니다.');
  }

  const safeSensitivity = clamp(sensitivity, 10, 95);
  // 민감도가 높을수록 낮은 임계값에서도 선을 살림 (임계값 범위 약 35 ~ 210)
  const threshold = Math.round(230 - safeSensitivity * 2.05);
  const color = GUIDE_LINE_COLORS[colorKey] || GUIDE_LINE_COLORS.mint;

  const pixelCount = width * height;
  const gray = new Float32Array(pixelCount);

  for (let i = 0; i < pixelCount; i++) {
    const idx = i * 4;
    const a = rgbaData[idx + 3] / 255;
    gray[i] = (0.299 * rgbaData[idx] + 0.587 * rgbaData[idx + 1] + 0.114 * rgbaData[idx + 2]) * a;
  }

  // 노이즈 억제를 위한 가벼운 3x3 박스 스무딩
  const blurred = new Float32Array(pixelCount);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const c = y * width + x;
      blurred[c] =
        (gray[c - width - 1] + gray[c - width] * 2 + gray[c - width + 1] +
          gray[c - 1] * 2 + gray[c] * 4 + gray[c + 1] * 2 +
          gray[c + width - 1] + gray[c + width] * 2 + gray[c + width + 1]) / 16;
    }
  }

  const out = new Uint8ClampedArray(pixelCount * 4);
  let edgePixelCount = 0;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const c = y * width + x;
      const tl = blurred[c - width - 1];
      const tc = blurred[c - width];
      const tr = blurred[c - width + 1];
      const ml = blurred[c - 1];
      const mr = blurred[c + 1];
      const bl = blurred[c + width - 1];
      const bc = blurred[c + width];
      const br = blurred[c + width + 1];

      const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      const mag = Math.sqrt(gx * gx + gy * gy);

      if (mag >= threshold) {
        const outIdx = c * 4;
        const alpha = clamp(Math.round(((mag - threshold) / Math.max(40, 255 - threshold)) * 210 + 75), 80, 255);
        out[outIdx] = color.r;
        out[outIdx + 1] = color.g;
        out[outIdx + 2] = color.b;
        out[outIdx + 3] = alpha;
        edgePixelCount += 1;
      }
    }
  }

  return {
    rgba: out,
    width,
    height,
    edgePixelCount,
    edgeDensityPct: Math.round((edgePixelCount / pixelCount) * 1000) / 10
  };
}
