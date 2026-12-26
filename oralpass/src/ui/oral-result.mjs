import { scoreQuestionByKeywords } from '../core/exam-engine.mjs';
import { isProActive } from '../services/monetization.mjs';
import { escapeHtml } from './dom.mjs';
import { openProModal } from './pro-modal.mjs';

export function renderMockResultView(container, session, ctx, onExit) {
  const res = session.result;
  const isPro = isProActive(ctx.state);
  const coachCopy = res.passed
    ? '합격권 감각을 잡으셨습니다! 실제 구술장 돌발·심화 질문에도 흔들리지 않도록 심화 30문항과 출퇴근 오디오북으로 만점 굳히기에 들어가세요.'
    : '구술 시험은 핵심 채점 키워드 1~2개 차이로 당락이 갈립니다. 심화 기출 30문항과 무제한 모의면접으로 시험 전까지 완벽히 체화해 보세요.';

  container.innerHTML = `
    <section class="card" aria-live="polite">
      <div class="section-head">
        <div>
          <span class="badge ${res.passed ? 'badge--pass' : 'badge--alert'}">
            ${res.passed ? '합격 기준 충족 (70점 이상)' : '보완 필요 (70점 미만)'}
          </span>
          <h2 class="section-title" style="margin-top:6px;">${escapeHtml(session.modeLabel)} 채점 결과</h2>
        </div>
        <div class="tabular-nums" style="font-size:1.75rem; font-weight:800; color:${res.passed ? 'var(--pass)' : 'var(--timer-alert)'};">
          ${res.totalScore}점 <span style="font-size:0.9rem; color:var(--text-muted);">/ ${res.maxTotalScore}</span>
        </div>
      </div>

      <p style="margin:0 0 14px; font-size:0.92rem; color:var(--text-secondary);">${escapeHtml(res.feedback)}</p>

      <div class="kpi-grid" style="margin-bottom:14px;">
        ${res.trackBreakdown.map((t) => `
          <div class="kpi-box">
            <div class="kpi-label">${escapeHtml(t.label)}</div>
            <div class="kpi-value tabular-nums">${t.score}점 <span style="font-size:0.75rem; color:var(--text-muted);">(${t.rate}%)</span></div>
          </div>
        `).join('')}
      </div>

      <div style="display:grid; gap:8px; margin-bottom:16px;">
        ${session.questions.map((q, idx) => {
          const checked = session.checkedByIndex[idx].filter(Boolean).length;
          const pts = scoreQuestionByKeywords(q.keywords.length, checked, 25);
          const bookmarked = ctx.state.bookmarks.includes(q.id);
          return `
            <div class="question-box" style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
              <div style="min-width:0;">
                <div class="badge badge--brand" style="margin-bottom:4px;">${idx + 1}번 · ${escapeHtml(q.categoryLabel)}</div>
                <div style="font-size:0.88rem; font-weight:700;">${escapeHtml(q.question)}</div>
                <div class="tabular-nums" style="font-size:0.78rem; color:var(--text-muted); margin-top:2px;">키워드 ${checked}/${q.keywords.length} · ${pts}점</div>
              </div>
              <button type="button" class="btn btn--sm ${bookmarked ? 'btn--soft' : ''}" data-bm="${escapeHtml(q.id)}">
                ${bookmarked ? '북마크됨' : '약점 저장'}
              </button>
            </div>
          `;
        }).join('')}
      </div>

      ${!isPro ? `
        <div class="result-upsell-box">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
            <strong>실전 합격 완성 · 90일 합격패스</strong>
            <span class="plan-save-pill">하루 약 88원 · 자동결제 없음</span>
          </div>
          <p class="section-desc" style="margin:0 0 10px;">${escapeHtml(coachCopy)}</p>
          <button type="button" id="btn-result-open-pro" class="btn btn--pass btn--block">
            심화 30문항 · 무제한 모의면접 열기 (광고 해금 / PRO)
          </button>
        </div>
      ` : ''}

      <button type="button" id="btn-exit-result" class="btn btn--primary btn--block">면접 스튜디오로 돌아가기</button>
    </section>
  `;

  container.querySelectorAll('[data-bm]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.toggleBookmark(btn.getAttribute('data-bm'));
      renderMockResultView(container, session, ctx, onExit);
    });
  });
  container.querySelector('#btn-result-open-pro')?.addEventListener('click', () => {
    openProModal(ctx, coachCopy);
  });
  container.querySelector('#btn-exit-result')?.addEventListener('click', onExit);
}

export function renderOralQuestionCard(q, { accessible, expanded, bookmarked, isPlaying }) {
  const firstKw = q.keywords?.[0] || '';
  const hiddenKwCount = Math.max(0, (q.keywords?.length || 4) - 1);

  return `
    <article class="question-box" style="background:var(--bg-surface); ${isPlaying ? 'border-color:var(--brand-primary); background:var(--brand-soft);' : ''}">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
        <div>
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:4px;">
            <span class="badge badge--brand">${escapeHtml(q.categoryLabel)}</span>
            <span class="badge ${q.isFree ? 'badge--pass' : accessible ? 'badge--brand' : 'badge--warn'}">
              ${q.isFree ? '무료' : accessible ? '해금됨' : '심화 기출 · 잠금'}
            </span>
          </div>
          <h3 style="margin:0; font-size:0.94rem; font-weight:700;">${escapeHtml(q.question)}</h3>
        </div>
        <button type="button" class="btn btn--sm ${bookmarked ? 'btn--soft' : ''}" data-bm-list="${escapeHtml(q.id)}" aria-label="약점 북마크">
          ${bookmarked ? '★' : '☆'}
        </button>
      </div>

      ${!accessible ? `
        <div class="locked-teaser-box">
          <span class="badge badge--brand"># ${escapeHtml(firstKw)}</span>
          <span class="locked-teaser-mask">+ 핵심 채점 키워드 ${hiddenKwCount}개 · 30초 두괄식 모범답변 · 감점 팁 포함</span>
        </div>
      ` : ''}

      <div style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;">
        ${accessible ? `
          <button type="button" class="btn btn--sm btn--primary" data-toggle-q="${escapeHtml(q.id)}">
            ${expanded ? '답변 닫기' : '키워드 · 모범답변 보기'}
          </button>
          <button type="button" class="btn btn--sm" data-speak-q="${escapeHtml(q.id)}">음성 듣기</button>
        ` : `
          <button type="button" class="btn btn--sm btn--soft" data-unlock-q="${escapeHtml(q.id)}">
            심화 모범답변 · 키워드 열기 (광고 무료 / 하루 88원 PRO)
          </button>
        `}
      </div>

      ${accessible && expanded ? `
        <div style="margin-top:10px; padding-top:10px; border-top:1px solid var(--border); font-size:0.86rem;">
          <div style="margin-bottom:6px; display:flex; flex-wrap:wrap; gap:6px;">
            ${q.keywords.map((kw) => `<span class="badge badge--muted"># ${escapeHtml(kw)}</span>`).join('')}
          </div>
          <p style="margin:6px 0; line-height:1.6;">${escapeHtml(q.modelAnswer)}</p>
          <p style="margin:0; color:var(--brand-primary); font-weight:600; font-size:0.82rem;">감점 방지 팁: ${escapeHtml(q.examinerTip)}</p>
        </div>
      ` : ''}
    </article>
  `;
}
