import {
  BODYBUILDING_POSES,
  COMPARISON_TABLES,
  PRACTICAL_EXERCISES,
  REFORMER_ROUTINES,
  REFORMER_SPRINGS
} from '../data/practical-reference.mjs';
import { escapeHtml } from './dom.mjs';

const viewState = {
  section: 'all', // 'all' | 'kspo' | 'pilates' | 'compare'
  query: ''
};

function matchesQuery(text, q) {
  if (!q) return true;
  return String(text).toLowerCase().includes(q);
}

export function renderReferenceView(container) {
  const q = viewState.query.trim().toLowerCase();
  const showKspo = viewState.section === 'all' || viewState.section === 'kspo';
  const showPilates = viewState.section === 'all' || viewState.section === 'pilates';
  const showCompare = viewState.section === 'all' || viewState.section === 'compare';

  const poses = BODYBUILDING_POSES.filter((p) =>
    matchesQuery(`${p.name} ${p.engName} ${p.focusMuscles} ${p.cue} ${p.deductionPoint}`, q)
  );
  const exercises = PRACTICAL_EXERCISES.filter((e) =>
    matchesQuery(`${e.name} ${e.part} ${e.muscles} ${e.breath} ${e.deduction}`, q)
  );
  const springs = REFORMER_SPRINGS.filter((s) =>
    matchesQuery(`${s.color} ${s.resistance} ${s.role} ${s.usage}`, q)
  );
  const routines = REFORMER_ROUTINES.filter((r) =>
    matchesQuery(`${r.name} ${r.springs} ${r.headrest} ${r.focus}`, q)
  );
  const comparisons = COMPARISON_TABLES.filter((t) =>
    matchesQuery(`${t.title} ${t.columns.join(' ')} ${t.rows.flat().join(' ')}`, q)
  );

  container.innerHTML = `
    <section class="card">
      <div class="section-head">
        <div>
          <h2 class="section-title">시험장 대기실 5분 초압축 요약집</h2>
          <p class="section-desc">보디빌딩 7대 규정 포즈·실기 16선 · 리포머 스프링 저항표 · 질환/트레이닝 1초 비교표</p>
        </div>
        <span class="badge badge--pass">무료 전체 개방</span>
      </div>

      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
        <label for="ref-search" class="sr-only">요약집 키워드 검색</label>
        <input id="ref-search" type="search" class="input" style="flex:1; min-width:200px;"
          placeholder="예: 스쿼트, 랫 스프레드, 노란색, 협착증, 근비대..." value="${escapeHtml(viewState.query)}" />
        ${viewState.query ? '<button type="button" id="btn-clear-ref" class="btn btn--sm">검색 지우기</button>' : ''}
      </div>

      <div class="chip-row" role="group" aria-label="요약집 섹션 필터">
        <button type="button" class="chip" data-ref-sec="all" aria-pressed="${viewState.section === 'all'}">전체 요약</button>
        <button type="button" class="chip" data-ref-sec="kspo" aria-pressed="${viewState.section === 'kspo'}">① 포즈 · 웨이트 16선</button>
        <button type="button" class="chip" data-ref-sec="pilates" aria-pressed="${viewState.section === 'pilates'}">② 리포머 스프링 · 동작</button>
        <button type="button" class="chip" data-ref-sec="compare" aria-pressed="${viewState.section === 'compare'}">③ 1초 암기 비교표 3선</button>
      </div>
    </section>

    ${showKspo ? `
      <section class="card">
        <div class="section-head">
          <div>
            <h3 class="section-title">① 보디빌딩 남자 7대 규정 포즈</h3>
            <p class="section-desc">전면(1~2) → 측면(3) → 후면(4~5) → 측면(6) → 복부·하체(7) 순서 암기</p>
          </div>
          <span class="badge badge--brand tabular-nums">${poses.length} / 7</span>
        </div>
        ${poses.length === 0 ? '<p class="section-desc">일치하는 규정 포즈가 없습니다.</p>' : `
          <div class="grid-cards">
            ${poses.map((p) => `
              <article class="question-box" style="padding:12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                  <strong style="font-size:0.92rem;"><span class="badge badge--brand tabular-nums">${p.order}번</span> ${escapeHtml(p.name)}</strong>
                  <span style="font-size:0.74rem; color:var(--text-muted);">${escapeHtml(p.engName)}</span>
                </div>
                <div style="font-size:0.81rem; color:var(--text-secondary);"><strong>강조근:</strong> ${escapeHtml(p.focusMuscles)}</div>
                <div style="font-size:0.81rem; margin-top:3px;"><strong>큐잉:</strong> ${escapeHtml(p.cue)}</div>
                <div style="font-size:0.79rem; color:var(--timer-alert); margin-top:4px; font-weight:600;">감점 주의: ${escapeHtml(p.deductionPoint)}</div>
              </article>
            `).join('')}
          </div>
        `}

        <div class="section-head" style="margin-top:18px;">
          <div>
            <h3 class="section-title">부위별 핵심 웨이트 실기 동작 16선</h3>
            <p class="section-desc">신용어·구용어 주동근, 신장성 흡기/단축성 호기, 감독관 단골 감점 포인트</p>
          </div>
          <span class="badge badge--brand tabular-nums">${exercises.length} / 16</span>
        </div>
        ${exercises.length === 0 ? '<p class="section-desc">일치하는 실기 동작이 없습니다.</p>' : `
          <div class="table-scroll-wrap ref-table-wrap">
            <table class="ref-table">
              <thead>
                <tr><th>동작 (부위)</th><th>주동근 (신·구용어)</th><th>호흡 타이밍</th><th>감독관 감점 포인트</th></tr>
              </thead>
              <tbody>
                ${exercises.map((e) => `
                  <tr>
                    <td><strong>${escapeHtml(e.name)}</strong><br /><span class="badge badge--muted">${escapeHtml(e.part)}</span></td>
                    <td>${escapeHtml(e.muscles)}</td>
                    <td>${escapeHtml(e.breath)}</td>
                    <td style="color:var(--timer-alert); font-weight:600;">${escapeHtml(e.deduction)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </section>
    ` : ''}

    ${showPilates ? `
      <section class="card">
        <div class="section-head">
          <div>
            <h3 class="section-title">② 필라테스 리포머 스프링 색상별 표준 저항표</h3>
            <p class="section-desc">기구 제조사 표준(Yellow &lt; Blue &lt; Red &lt; Green) 기준 저항 매칭</p>
          </div>
        </div>
        <div class="grid-cards" style="margin-bottom:16px;">
          ${springs.map((s) => `
            <div class="question-box" style="padding:12px; display:flex; gap:10px; align-items:flex-start;">
              <span class="spring-dot" style="background:${escapeHtml(s.swatch)};" aria-hidden="true"></span>
              <div>
                <div style="font-weight:800; font-size:0.9rem;">${escapeHtml(s.color)} · <span style="color:var(--brand-primary);">${escapeHtml(s.resistance)}</span></div>
                <div style="font-size:0.81rem; color:var(--text-secondary); margin-top:3px;">${escapeHtml(s.role)}</div>
                <div style="font-size:0.79rem; margin-top:3px;"><strong>대표 적용:</strong> ${escapeHtml(s.usage)}</div>
              </div>
            </div>
          `).join('')}
        </div>

        <h3 class="section-title" style="margin-bottom:8px;">리포머 대표 6대 동작 스프링 · 헤드레스트 일람표</h3>
        <div class="table-scroll-wrap ref-table-wrap">
          <table class="ref-table">
            <thead>
              <tr><th>대표 동작</th><th>권장 스프링</th><th>헤드레스트</th><th>핵심 정렬 &amp; 감점 주의</th></tr>
            </thead>
            <tbody>
              ${routines.map((r) => `
                <tr>
                  <td><strong>${escapeHtml(r.name)}</strong></td>
                  <td><span class="badge badge--brand">${escapeHtml(r.springs)}</span></td>
                  <td><strong>${escapeHtml(r.headrest)}</strong></td>
                  <td>${escapeHtml(r.focus)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    ` : ''}

    ${showCompare ? `
      <section class="card">
        <div class="section-head">
          <div>
            <h3 class="section-title">③ 시험 직전 1초 암기 필수 비교표 3선</h3>
            <p class="section-desc">가장 헷갈리는 척추 질환 방향성 · 교차증후군 · 트레이닝 강도 수치 완벽 대조</p>
          </div>
        </div>
        <div class="stack-list">
          ${comparisons.map((tbl) => `
            <div style="min-width:0; max-width:100%;">
              <h4 style="margin:0 0 8px; font-size:0.94rem; font-weight:800; color:var(--brand-primary);">${escapeHtml(tbl.title)}</h4>
              <div class="table-scroll-wrap ref-table-wrap">
                <table class="ref-table">
                  <thead>
                    <tr>${tbl.columns.map((col) => `<th>${escapeHtml(col)}</th>`).join('')}</tr>
                  </thead>
                  <tbody>
                    ${tbl.rows.map((row) => `
                      <tr>${row.map((cell, idx) => `<td${idx === 0 ? ' style="font-weight:700; background:var(--bg-subtle);"' : ''}>${escapeHtml(cell)}</td>`).join('')}</tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          `).join('')}
        </div>
      </section>
    ` : ''}
  `;

  const searchInput = container.querySelector('#ref-search');
  searchInput?.addEventListener('input', (e) => {
    const pos = e.target.selectionStart;
    viewState.query = e.target.value;
    renderReferenceView(container);
    const next = container.querySelector('#ref-search');
    if (next) {
      next.focus();
      next.setSelectionRange(pos, pos);
    }
  });

  container.querySelector('#btn-clear-ref')?.addEventListener('click', () => {
    viewState.query = '';
    renderReferenceView(container);
  });

  container.querySelectorAll('[data-ref-sec]').forEach((btn) => {
    btn.addEventListener('click', () => {
      viewState.section = btn.getAttribute('data-ref-sec');
      renderReferenceView(container);
    });
  });
}
