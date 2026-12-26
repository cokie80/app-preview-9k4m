import { POSE_CATEGORIES, getPosesByCategory, buildOpticalGuideSvg } from '../data/poses-db.mjs';
import { hasUnlockedProContent } from '../services/monetization.mjs';
import { escapeHtml } from './dom.mjs';

export function renderPosesTab(state, runtime) {
  const activeCat = runtime.selectedCategory || 'all';
  const poses = getPosesByCategory(activeCat);
  const unlockedPro = hasUnlockedProContent(state);

  return `
    <section aria-labelledby="poses-heading">
      <div class="section-head">
        <h2 id="poses-heading" class="section-title">프로 광학 포커스 구도 도감 (24종)</h2>
        <p class="section-desc">촌스러운 막대인간 대신 정교한 기준선·초록 포커스 브래킷·제안점 과녁과 함께 권장 배율(줌)·밝기(EV)·초점 위치가 자동으로 세팅됩니다.</p>
      </div>

      ${
        !unlockedPro
          ? `
        <div class="card" style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; border-color:rgba(52,211,153,0.35); background:rgba(16,185,129,0.08);">
          <div>
            <strong style="font-size:0.88rem; color:var(--accent-mint-bright);">무료 12종 즉시 사용 · PRO 12종 + 아이폰 기종 20종 필터</strong>
            <p style="margin:2px 0 0; font-size:0.78rem; color:var(--text-secondary);">커피 한 잔 값(4,900원) 평생 소장 또는 짧은 광고 1편으로 오늘 자정까지 전 기능을 열어보세요.</p>
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn-secondary" data-action="watch-reward-ad">광고 보고 오늘 전체 해금</button>
            <button type="button" class="vf-chip is-active" data-tab-jump="pro">평생 소장 보기</button>
          </div>
        </div>
      `
          : ''
      }

      <div class="category-tabs" role="tablist" aria-label="포즈 카테고리">
        ${POSE_CATEGORIES.map(
          (cat) => `
          <button type="button" role="tab" aria-selected="${activeCat === cat.id}" class="cat-chip ${activeCat === cat.id ? 'is-active' : ''}" data-action="filter-pose-category" data-category="${cat.id}">
            ${escapeHtml(cat.label)}
          </button>
        `
        ).join('')}
      </div>

      <div class="pose-grid">
        ${poses
          .map((pose) => {
            const isLocked = pose.isPro && !unlockedPro;
            const isSelected = !state.useCustomOverlay && state.activePoseId === pose.id;
            const isFav = state.favorites.includes(pose.id);
            const evStr = pose.recommendedEvHint >= 0 ? `+${pose.recommendedEvHint.toFixed(1)}` : pose.recommendedEvHint.toFixed(1);

            return `
              <article class="pose-card ${isSelected ? 'is-selected' : ''}">
                <div class="pose-thumb">
                  ${
                    pose.isPro
                      ? `<span class="pose-lock-tag">${unlockedPro ? 'PRO 해금됨' : '🔒 PRO'}</span>`
                      : `<span class="pose-free-tag">무료</span>`
                  }
                  <svg viewBox="0 0 300 400" width="100%" height="100%" aria-hidden="true">
                    ${buildOpticalGuideSvg(pose, { showContour: true, isMatched: true })}
                  </svg>
                  <div class="pose-spec-tag">${pose.recommendedZoomValue.toFixed(1)}x 줌 · 밝기 ${evStr} EV</div>
                </div>

                <div style="flex:1;">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:4px;">
                    <h3 class="pose-card-title">${escapeHtml(pose.title)}</h3>
                    <button type="button" class="vf-chip" style="padding:2px 7px;" data-action="toggle-favorite" data-pose-id="${pose.id}" aria-label="${escapeHtml(pose.title)} 즐겨찾기">
                      ${isFav ? '★' : '☆'}
                    </button>
                  </div>
                  <p class="pose-card-sub" style="margin-top:3px;">${escapeHtml(pose.subtitle)}</p>
                </div>

                <button type="button" class="${isLocked ? 'btn-amber' : 'btn-primary'}" style="padding:9px 10px; font-size:0.8rem;" data-action="apply-pose-to-camera" data-pose-id="${pose.id}">
                  ${isLocked ? 'PRO 해금하고 쓰기' : isSelected ? '✓ 현재 적용 중 (카메라로)' : '이 구도+세팅으로 촬영'}
                </button>
              </article>
            `;
          })
          .join('')}
      </div>
    </section>
  `;
}
