import { GUIDE_LINE_COLORS } from '../core/edge-extractor.mjs';
import { getCustomGuideSlotStatus } from '../services/monetization.mjs';
import { escapeHtml } from './dom.mjs';

export function renderCustomTab(state, runtime) {
  const slot = getCustomGuideSlotStatus(state);
  const draft = runtime.customDraft;

  return `
    <section aria-labelledby="custom-heading">
      <div class="section-head">
        <h2 id="custom-heading" class="section-title">내 캡처 사진 → 투명 윤곽선 가이드 변환</h2>
        <p class="section-desc">인스타·핀터레스트에서 저장해 둔 워너비 사진을 불러오면 배경은 투명하게 지우고 핵심 구도 윤곽선만 추출해 카메라 위에 띄워줍니다. (외부 서버 전송 0%)</p>
      </div>

      <div class="card">
        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; margin-bottom:12px;">
          <div>
            <strong style="font-size:0.9rem;">저장된 내 윤곽선 슬롯: ${slot.used} / ${slot.isPro ? `${slot.limit}개 (PRO)` : `${slot.limit}개`}</strong>
            <p style="margin:2px 0 0; font-size:0.77rem; color:var(--text-muted);">사진을 업로드하거나 샘플 구도로 즉시 윤곽선 추출을 시험해 보세요.</p>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <label for="custom-photo-input" class="btn-primary" style="width:auto; display:inline-block; cursor:pointer; padding:9px 14px;">
              + 내 앨범 사진 불러오기
            </label>
            <input id="custom-photo-input" type="file" accept="image/*" hidden />
            <button type="button" class="btn-secondary" data-action="load-sample-reference">샘플 화보로 테스트</button>
          </div>
        </div>

        ${
          draft
            ? `
          <div style="background:var(--bg-elevated); border:1px solid var(--border-strong); border-radius:14px; padding:14px; margin-top:10px;">
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:12px; align-items:center;">
              <div style="aspect-ratio:3/4; max-width:220px; margin:0 auto; background:#070B13; border-radius:10px; overflow:hidden; border:1px solid var(--border-subtle);">
                <img src="${draft.edgeDataUrl}" alt="추출된 투명 윤곽선 미리보기" style="width:100%; height:100%; object-fit:cover;" />
              </div>
              <div>
                <div style="margin-bottom:10px;">
                  <label for="custom-guide-name" class="control-label" style="display:block; margin-bottom:4px;">구도 이름</label>
                  <input id="custom-guide-name" type="text" maxlength="28" value="${escapeHtml(draft.name)}" style="width:100%; padding:9px 11px; border-radius:8px; border:1px solid var(--border-strong); background:var(--bg-surface); color:var(--text-primary);" />
                </div>

                <div class="control-row">
                  <label class="control-label" for="custom-sensitivity">윤곽선 세밀도 (${draft.sensitivity})</label>
                  <input id="custom-sensitivity" class="range-input" type="range" min="20" max="90" step="5" value="${draft.sensitivity}" data-action="adjust-custom-sensitivity" />
                </div>

                <div class="control-row">
                  <span class="control-label">선 색상</span>
                  <div style="display:flex; gap:5px;">
                    ${Object.keys(GUIDE_LINE_COLORS)
                      .map(
                        (ck) => `
                      <button type="button" class="vf-chip ${draft.colorKey === ck ? 'is-active' : ''}" data-action="set-custom-color" data-color="${ck}">
                        ${ck === 'mint' ? '민트' : ck === 'white' ? '화이트' : ck === 'amber' ? '앰버' : '코랄'}
                      </button>
                    `
                      )
                      .join('')}
                  </div>
                </div>

                <p style="font-size:0.75rem; color:var(--text-muted); margin:8px 0 12px;">검출된 윤곽 밀도: ${draft.edgeDensityPct}% · 카메라 위에 반투명하게 겹쳐집니다.</p>

                <div style="display:flex; gap:8px;">
                  <button type="button" class="btn-primary" data-action="save-custom-guide">저장하고 카메라에 띄우기</button>
                </div>
              </div>
            </div>
          </div>
        `
            : ''
        }
      </div>

      <div class="card">
        <strong style="display:block; font-size:0.9rem; margin-bottom:10px;">내가 만든 윤곽선 가이드 보관함</strong>
        ${
          state.customGuides.length === 0
            ? `
          <div role="status" style="text-align:center; padding:26px 12px; color:var(--text-muted); font-size:0.84rem;">
            아직 저장한 커스텀 윤곽선이 없습니다.<br />위에서 <strong>[내 앨범 사진 불러오기]</strong> 또는 <strong>[샘플 화보로 테스트]</strong>를 눌러 첫 가이드를 만들어 보세요!
          </div>
        `
            : `
          <div class="pose-grid">
            ${state.customGuides
              .map(
                (item) => `
              <article class="pose-card ${state.useCustomOverlay && runtime.activeCustomId === item.id ? 'is-selected' : ''}">
                <div class="pose-thumb">
                  <img src="${item.edgeDataUrl}" alt="${escapeHtml(item.name)}" style="width:100%; height:100%; object-fit:cover;" />
                </div>
                <h3 class="pose-card-title">${escapeHtml(item.name)}</h3>
                <div style="display:flex; gap:6px;">
                  <button type="button" class="btn-primary" style="padding:8px; font-size:0.78rem;" data-action="use-saved-custom" data-id="${item.id}">카메라 적용</button>
                  <button type="button" class="btn-secondary" style="padding:8px 10px; font-size:0.78rem;" data-action="delete-saved-custom" data-id="${item.id}" aria-label="${escapeHtml(item.name)} 삭제">삭제</button>
                </div>
              </article>
            `
              )
              .join('')}
          </div>
        `
        }
      </div>
    </section>
  `;
}
