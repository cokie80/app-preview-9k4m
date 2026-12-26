import { FILTER_CATEGORIES, getFilterById, getFiltersByCategory } from '../data/filters-db.mjs';
import { hasUnlockedProContent } from '../services/monetization.mjs';
import { escapeHtml } from './dom.mjs';

export function renderStudioTab(state, runtime) {
  const shot = runtime.lastCapture;
  const videoClip = runtime.lastVideo;
  const unlockedPro = hasUnlockedProContent(state);
  const currentFilter = getFilterById(state.activeFilterId);
  const showOriginalCompare = Boolean(runtime.compareOriginal);
  const studioFilterCat = runtime.studioFilterCat || 'all';
  const filters = getFiltersByCategory(studioFilterCat);

  return `
    <section aria-labelledby="studio-heading">
      <div class="section-head">
        <h2 id="studio-heading" class="section-title">아이폰 기종별 색감 스튜디오 · 동영상 & 구도 채점</h2>
        <p class="section-desc">iPhone 6s 청순 쿨톤부터 iPhone XS 골든 스킨, iPhone 16 Pro 사진 스타일까지 20종 색감을 무손실 원본과 비교해 저장하고 촬영한 릴스 영상을 확인합니다.</p>
      </div>

      ${
        videoClip
          ? `
        <div class="card" style="border-color:rgba(248,113,113,0.45);">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
            <div>
              <span class="brand-badge" style="background:rgba(239,68,68,0.18); color:#FCA5A5; border-color:rgba(239,68,68,0.4);">🎬 방금 촬영한 감성 동영상 (${videoClip.durationSec}초)</span>
              <p style="margin:4px 0 0; font-size:0.78rem; color:var(--text-secondary);">적용된 색감: ${escapeHtml(videoClip.filterName)} · 해상도 ${videoClip.width}×${videoClip.height}</p>
            </div>
            <button type="button" class="btn-primary" style="width:auto; padding:9px 16px;" data-action="download-recorded-video">
              동영상 파일 저장 (.${escapeHtml(videoClip.ext)})
            </button>
          </div>
          <div class="studio-preview-frame">
            <video src="${videoClip.videoUrl}" controls playsinline loop></video>
          </div>
        </div>
      `
          : ''
      }

      ${
        !shot
          ? `
        <div class="card" role="status" style="text-align:center; padding:30px 16px;">
          <p style="margin:0 0 10px; font-size:0.92rem; color:var(--text-primary); font-weight:700;">사진을 촬영하거나 앨범에서 불러오면 20종 아이폰 기종·필름 색감 비교와 100점 구도 채점이 표시됩니다.</p>
          <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:10px; margin-top:14px;">
            <button type="button" class="btn-primary" style="width:auto; padding:11px 20px;" data-tab-jump="camera">카메라로 사진·영상 찍기</button>
            <label for="studio-import-input" class="btn-secondary" style="cursor:pointer;">내 앨범 사진 아이폰 색감 입히기</label>
            <input id="studio-import-input" type="file" accept="image/*" hidden />
          </div>
        </div>
      `
          : `
        <div class="camera-layout">
          <div>
            <div class="studio-preview-frame">
              <img src="${showOriginalCompare ? shot.originalDataUrl : shot.filteredDataUrl}" alt="촬영 결과 미리보기" />
            </div>
            <div style="display:flex; gap:8px; margin-bottom:10px;">
              <button type="button" class="btn-secondary" style="flex:1;" data-action="toggle-studio-compare">
                ${showOriginalCompare ? '현재: 순정 원본 보는 중 (필터 켜기)' : `원본 vs ${escapeHtml(currentFilter.name)} 비교`}
              </button>
              <label for="studio-import-input" class="btn-secondary" style="cursor:pointer; text-align:center;">다른 사진 열기</label>
              <input id="studio-import-input" type="file" accept="image/*" hidden />
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              <button type="button" class="btn-secondary" data-action="download-original-photo">무손실 원본 저장</button>
              <button type="button" class="btn-primary" data-action="download-filtered-photo">${escapeHtml(currentFilter.name)} 저장</button>
            </div>
          </div>

          <div>
            <div class="card">
              <div class="score-ring-row">
                <div class="score-circle">
                  <span class="score-num">${shot.report.totalScore}</span>
                  <span class="score-unit">/ 100점</span>
                </div>
                <div>
                  <span class="brand-badge">${escapeHtml(shot.report.gradeLabel)}</span>
                  <h3 style="margin:5px 0 2px; font-size:1rem;">실시간 구도 · 수평 · 노출 진단</h3>
                  <p style="margin:0; font-size:0.76rem; color:var(--text-muted);">
                    수평 ${shot.report.breakdown.levelScore}/35 · 비율 ${shot.report.breakdown.ratioScore}/30 · 노출 ${shot.report.breakdown.exposureScore}/20 · 선명도 ${shot.report.breakdown.focusScore}/15
                  </p>
                </div>
              </div>

              <div class="tip-pair-grid">
                <div class="tip-box">
                  <span class="tip-role photographer">잘 찍힌 포인트</span>
                  <ul style="margin:4px 0 0; padding-left:18px;">
                    ${shot.report.strengths.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
                  </ul>
                </div>
                <div class="tip-box">
                  <span class="tip-role model">한 끗 업그레이드 팁</span>
                  <ul style="margin:4px 0 0; padding-left:18px;">
                    ${shot.report.tips.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}
                  </ul>
                </div>
              </div>
            </div>

            <div class="card">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <strong style="font-size:0.9rem;">20종 아이폰 기종 & 필름 프리셋 (${escapeHtml(currentFilter.name)})</strong>
                <span style="font-size:0.75rem; color:var(--text-muted);">강도 ${state.filterIntensity}%</span>
              </div>

              <input class="range-input" style="width:100%; margin-bottom:10px;" type="range" min="0" max="100" step="5" value="${state.filterIntensity}" data-action="change-studio-filter-intensity" aria-label="필터 강도 조절" />

              <div class="category-tabs" style="margin-bottom:10px;">
                ${FILTER_CATEGORIES.map(
                  (fc) => `
                  <button type="button" class="cat-chip ${studioFilterCat === fc.id ? 'is-active' : ''}" data-action="set-studio-filter-cat" data-cat="${fc.id}">
                    ${escapeHtml(fc.label)}
                  </button>
                `
                ).join('')}
              </div>

              <div class="filter-grid">
                ${filters
                  .map((f) => {
                    const locked = f.isPro && !unlockedPro;
                    return `
                      <button type="button" class="filter-chip-card ${state.activeFilterId === f.id ? 'is-active' : ''}" data-action="apply-studio-filter" data-filter-id="${f.id}">
                        <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.68rem; margin-bottom:2px;">
                          <span style="color:${f.accent}; font-weight:800;">● ${escapeHtml(f.badge)}</span>
                          ${locked ? '<span>🔒</span>' : ''}
                        </div>
                        <div style="font-size:0.81rem; font-weight:800;">${escapeHtml(f.name)}</div>
                        <div style="font-size:0.68rem; color:var(--text-muted);">${escapeHtml(f.subLabel || '')}</div>
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          </div>
        </div>
      `
      }
    </section>
  `;
}
