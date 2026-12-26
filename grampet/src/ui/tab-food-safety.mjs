import { FOOD_SAFETY_DB, filterFoodSafety } from '../data/food-safety-db.mjs';
import { t } from '../i18n/messages.mjs';
import { esc } from './dom.mjs';

let searchQuery = '';
let activeFilter = 'all';

export function renderFoodSafetyTab(container, { state, onAddSafetyTreat }) {
  const { lang } = state;
  const counts = {
    all: FOOD_SAFETY_DB.length,
    danger: FOOD_SAFETY_DB.filter((x) => x.level === 'danger').length,
    caution: FOOD_SAFETY_DB.filter((x) => x.level === 'caution').length,
    safe: FOOD_SAFETY_DB.filter((x) => x.level === 'safe').length
  };
  const items = filterFoodSafety({ query: searchQuery, level: activeFilter });

  container.innerHTML = `
    <section class="card">
      <h2 class="card-title">${esc(t(lang, 'card_safety_header'))}</h2>
      <div class="field">
        <input
          class="input"
          id="safety-search"
          type="search"
          value="${esc(searchQuery)}"
          placeholder="${esc(t(lang, 'safety_search_placeholder'))}"
          aria-label="${esc(t(lang, 'safety_search_placeholder'))}"
        />
      </div>
      <div class="safety-filters" role="group" aria-label="Safety filter" style="margin-top:10px">
        ${['all', 'danger', 'caution', 'safe'].map((lv) => `
          <button type="button" class="seg-btn safety-filter-btn safety-filter-${lv}" data-safety-filter="${lv}" aria-pressed="${activeFilter === lv}">
            ${esc(t(lang, `safety_filter_${lv}`, { n: counts[lv] }))}
          </button>
        `).join('')}
      </div>
      <p class="muted" style="margin:10px 0 0">${esc(t(lang, 'safety_clinic_note'))}</p>
    </section>

    ${items.length === 0 ? `
      <section class="card"><p class="muted" style="margin:0">${esc(t(lang, 'safety_empty'))}</p></section>
    ` : `
      <div class="safety-grid">
        ${items.map((item) => {
          const name = item.names[lang] || item.names.ko;
          const reason = item.reasons[lang] || item.reasons.ko;
          const note = item.notes[lang] || item.notes.ko;
          const canAdd = item.level !== 'danger' && Number.isFinite(item.kcalPer10g);

          return `
            <article class="safety-card safety-card-${item.level}">
              <div class="safety-card-head">
                <span class="safety-badge safety-badge-${item.level}">${esc(t(lang, `safety_badge_${item.level}`))}</span>
                ${canAdd ? `<span class="safety-kcal num">${esc(t(lang, 'safety_kcal_10g', { kcal: item.kcalPer10g }))}</span>` : ''}
              </div>
              <h3 class="safety-name">${esc(name)}</h3>
              <p class="safety-reason">${esc(reason)}</p>
              <p class="safety-note">${esc(note)}</p>
              ${canAdd ? `
                <button type="button" class="btn btn-sm btn-safety-add" data-add-safety="${esc(item.id)}">
                  ${esc(t(lang, 'btn_add_safety_10g'))}
                </button>
              ` : ''}
            </article>
          `;
        }).join('')}
      </div>
    `}
  `;

  const inputEl = container.querySelector('#safety-search');
  inputEl?.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    const pos = inputEl.selectionEnd;
    renderFoodSafetyTab(container, { state, onAddSafetyTreat });
    const nextInput = container.querySelector('#safety-search');
    if (nextInput) {
      nextInput.focus();
      nextInput.setSelectionRange(pos, pos);
    }
  });

  container.querySelectorAll('[data-safety-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.safetyFilter;
      renderFoodSafetyTab(container, { state, onAddSafetyTreat });
    });
  });

  container.querySelectorAll('[data-add-safety]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const food = FOOD_SAFETY_DB.find((x) => x.id === btn.dataset.addSafety);
      if (food) onAddSafetyTreat(food);
    });
  });
}
