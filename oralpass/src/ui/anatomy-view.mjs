import { ANATOMY_CARDS, ANATOMY_GROUPS } from '../data/anatomy-cards.mjs';
import { speakKorean } from '../services/voice-recorder.mjs';
import { BODY_ZONES, renderBodyMapSvg } from './body-map-svg.mjs';
import { escapeHtml, showToast } from './dom.mjs';

const viewState = {
  group: 'all',
  query: '',
  primaryOrder: 'new_first', // 'new_first' | 'old_first'
  showAllDetails: false,
  expandedIds: new Set()
};

const GROUP_LABEL = {
  upper: '상체 근육',
  core: '코어 근육',
  lower: '하체 근육',
  terms: '뼈·움직임 용어'
};

export function renderAnatomyView(container, ctx) {
  const states = ctx.state.anatomyStates || {};
  const masteredCount = ANATOMY_CARDS.filter((c) => states[c.id] === 'mastered').length;
  const starredCount = ANATOMY_CARDS.filter((c) => states[c.id] === 'starred').length;
  const q = viewState.query.trim().toLowerCase();

  const filtered = ANATOMY_CARDS.filter((card) => {
    if (viewState.group === 'mastered' && states[card.id] !== 'mastered') return false;
    if (viewState.group === 'starred' && states[card.id] !== 'starred') return false;
    if (!['all', 'mastered', 'starred'].includes(viewState.group) && card.group !== viewState.group) {
      return false;
    }
    if (!q) return true;
    const zoneLabel = BODY_ZONES[card.bodyZone]?.label || '';
    const haystack = `${card.newTerm} ${card.oldTerm} ${card.engTerm} ${card.action} ${card.exercise} ${zoneLabel}`.toLowerCase();
    return haystack.includes(q);
  });

  container.innerHTML = `
    <section class="card">
      <div class="section-head">
        <div>
          <h2 class="section-title">해부학 신용어 · 구용어 인체 도감 45종</h2>
          <p class="section-desc">무료 전체 개방 · 필수 근육 37종(회전근개·심부코어·고관절 완비) + 뼈·움직임 8종 · SVG 위치 도해</p>
        </div>
        <span class="badge badge--pass tabular-nums">암기완료 ${masteredCount} / ${ANATOMY_CARDS.length}</span>
      </div>

      <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
        <label for="anatomy-search" class="sr-only">해부학 용어 검색</label>
        <input id="anatomy-search" type="search" class="input" style="flex:1; min-width:200px;"
          placeholder="예: 작은원근, 다열근, 이상근, 승모근, 횡격막, 외전..." value="${escapeHtml(viewState.query)}" />
        <button type="button" id="btn-toggle-order" class="btn btn--sm btn--soft">
          ${viewState.primaryOrder === 'new_first' ? '표기: 신용어 → 구용어' : '표기: 구용어 → 신용어'}
        </button>
        <button type="button" id="btn-toggle-details" class="btn btn--sm">
          ${viewState.showAllDetails ? '위치도해·기시정지 접기' : '위치도해·기시정지 펼치기'}
        </button>
      </div>

      <div class="chip-row" role="group" aria-label="해부학 분류 필터">
        ${ANATOMY_GROUPS.map((g) => `
          <button type="button" class="chip" data-group="${g.id}" aria-pressed="${viewState.group === g.id}">${escapeHtml(g.label)}</button>
        `).join('')}
        <button type="button" class="chip" data-group="starred" aria-pressed="${viewState.group === 'starred'}">
          헷갈림(${starredCount})
        </button>
        <button type="button" class="chip" data-group="mastered" aria-pressed="${viewState.group === 'mastered'}">
          암기완료(${masteredCount})
        </button>
      </div>
    </section>

    ${filtered.length === 0 ? `
      <section class="card" style="text-align:center;">
        <p class="section-desc" style="margin:0 0 10px;">조건에 맞는 해부학 카드가 없습니다.</p>
        <button type="button" id="btn-clear-anatomy-filter" class="btn btn--sm btn--primary">검색·필터 초기화</button>
      </section>
    ` : `
      <section class="grid-cards" aria-label="해부학 카드 목록">
        ${filtered.map((card) => {
          const cardState = states[card.id] || null;
          const isDetailOpen = viewState.showAllDetails || viewState.expandedIds.has(card.id);
          const firstTerm = viewState.primaryOrder === 'new_first' ? card.newTerm : card.oldTerm;
          const secondTerm = viewState.primaryOrder === 'new_first' ? `구: ${card.oldTerm}` : `신: ${card.newTerm}`;
          const zoneLabel = BODY_ZONES[card.bodyZone]?.label || '전신';
          return `
            <article class="card" style="${cardState === 'mastered' ? 'border-color:#86EFAC;' : cardState === 'starred' ? 'border-color:#FCD34D;' : ''}">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                <div>
                  <div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:5px;">
                    <span class="badge badge--brand">${escapeHtml(GROUP_LABEL[card.group] || '해부학')}</span>
                    <span class="badge badge--muted">${escapeHtml(zoneLabel)}</span>
                  </div>
                  <div class="term-pair">
                    <span class="term-new">${escapeHtml(firstTerm)}</span>
                    <span class="term-old">${escapeHtml(secondTerm)}</span>
                  </div>
                  <div class="term-eng">${escapeHtml(card.engTerm)}</div>
                </div>
                <button type="button" class="btn btn--sm" data-speak-card="${escapeHtml(card.id)}" aria-label="${escapeHtml(card.newTerm)} 발음 듣기">듣기</button>
              </div>

              <div style="margin-top:10px; font-size:0.86rem; color:var(--text-secondary);">
                <div><strong style="color:var(--text-primary);">작용·핵심:</strong> ${escapeHtml(card.action)}</div>
                <div style="margin-top:4px;"><strong style="color:var(--text-primary);">대표 동작:</strong> ${escapeHtml(card.exercise)}</div>
              </div>

              ${isDetailOpen ? `
                <div class="anatomy-detail-panel">
                  ${renderBodyMapSvg(card.bodyZone)}
                  <div class="question-box" style="padding:10px; font-size:0.82rem; flex:1; min-width:180px;">
                    <div><strong>기시(Origin):</strong> ${escapeHtml(card.origin)}</div>
                    <div style="margin-top:6px;"><strong>정지(Insertion):</strong> ${escapeHtml(card.insertion)}</div>
                  </div>
                </div>
              ` : ''}

              <div style="display:flex; gap:6px; margin-top:12px; flex-wrap:wrap;">
                <button type="button" class="btn btn--sm ${isDetailOpen ? 'btn--soft' : ''}" data-detail-card="${escapeHtml(card.id)}">
                  ${isDetailOpen ? '위치 도해 · 기시·정지 접기' : '위치 도해 · 기시·정지 보기'}
                </button>
                <button type="button" class="btn btn--sm ${cardState === 'starred' ? 'btn--soft' : ''}" data-status-card="${escapeHtml(card.id)}" data-status="starred">
                  ${cardState === 'starred' ? '★ 헷갈림 해제' : '☆ 헷갈림'}
                </button>
                <button type="button" class="btn btn--sm ${cardState === 'mastered' ? 'btn--pass' : ''}" data-status-card="${escapeHtml(card.id)}" data-status="mastered">
                  ${cardState === 'mastered' ? '✓ 암기완료' : '암기완료 체크'}
                </button>
              </div>
            </article>
          `;
        }).join('')}
      </section>
    `}
  `;

  const searchInput = container.querySelector('#anatomy-search');
  searchInput?.addEventListener('input', (e) => {
    const cursorPos = e.target.selectionStart;
    viewState.query = e.target.value;
    renderAnatomyView(container, ctx);
    const nextInput = container.querySelector('#anatomy-search');
    if (nextInput) {
      nextInput.focus();
      nextInput.setSelectionRange(cursorPos, cursorPos);
    }
  });

  container.querySelector('#btn-toggle-order')?.addEventListener('click', () => {
    viewState.primaryOrder = viewState.primaryOrder === 'new_first' ? 'old_first' : 'new_first';
    renderAnatomyView(container, ctx);
  });

  container.querySelector('#btn-toggle-details')?.addEventListener('click', () => {
    viewState.showAllDetails = !viewState.showAllDetails;
    renderAnatomyView(container, ctx);
  });

  container.querySelector('#btn-clear-anatomy-filter')?.addEventListener('click', () => {
    viewState.group = 'all';
    viewState.query = '';
    renderAnatomyView(container, ctx);
  });

  container.querySelectorAll('[data-group]').forEach((btn) => {
    btn.addEventListener('click', () => {
      viewState.group = btn.getAttribute('data-group');
      renderAnatomyView(container, ctx);
    });
  });

  container.querySelectorAll('[data-detail-card]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-detail-card');
      if (viewState.expandedIds.has(id)) {
        viewState.expandedIds.delete(id);
      } else {
        viewState.expandedIds.add(id);
      }
      renderAnatomyView(container, ctx);
    });
  });

  container.querySelectorAll('[data-status-card]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-status-card');
      const status = btn.getAttribute('data-status');
      ctx.setAnatomyStatus(id, status);
      renderAnatomyView(container, ctx);
    });
  });

  container.querySelectorAll('[data-speak-card]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = ANATOMY_CARDS.find((c) => c.id === btn.getAttribute('data-speak-card'));
      if (!card) return;
      const res = speakKorean(`${card.newTerm}. 구용어 ${card.oldTerm}. 주요 작용은 ${card.action}`);
      if (!res.supported) showToast('음성 읽기(TTS) 미지원 기기입니다. 카드 텍스트 설명으로 확인해 주세요.');
    });
  });
}
