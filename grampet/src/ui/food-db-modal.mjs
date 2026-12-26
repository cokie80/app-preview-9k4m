import { getFoodDisplayName, searchPetFoods } from '../data/pet-foods-db.mjs';
import { t } from '../i18n/messages.mjs';
import { esc } from './dom.mjs';

export function openFoodDbPickerModal(rootEl, closeFn, { lang, initialSpecies = 'all', onSelect }) {
  let species = initialSpecies === 'cat' || initialSpecies === 'dog' ? initialSpecies : 'all';
  let query = '';

  function render() {
    const items = searchPetFoods({ query, species });
    rootEl.innerHTML = `
      <div class="modal-panel modal-panel-lg" role="dialog" aria-modal="true" aria-labelledby="food-db-title">
        <div class="card-title" style="margin-bottom:4px">
          <h2 id="food-db-title" style="margin:0;font-size:1.05rem">${esc(t(lang, 'modal_food_db_title'))}</h2>
          <button type="button" class="btn btn-sm" data-modal-close>${esc(t(lang, 'modal_close'))}</button>
        </div>
        <div class="input-row" style="flex-wrap:wrap">
          <input class="input" id="food-db-search" type="search" value="${esc(query)}" placeholder="${esc(t(lang, 'food_db_search_placeholder'))}" />
        </div>
        <div class="seg-group" role="group" aria-label="${esc(t(lang, 'label_species'))}">
          <button type="button" class="seg-btn" data-db-sp="all" aria-pressed="${species === 'all'}">${esc(t(lang, 'filter_all'))} (32)</button>
          <button type="button" class="seg-btn" data-db-sp="dog" aria-pressed="${species === 'dog'}">${esc(t(lang, 'species_dog'))} (16)</button>
          <button type="button" class="seg-btn" data-db-sp="cat" aria-pressed="${species === 'cat'}">${esc(t(lang, 'species_cat'))} (16)</button>
        </div>
        <div class="db-list" role="list">
          ${items.length === 0 ? `<p class="muted">${esc(t(lang, 'food_db_empty'))}</p>` : items.map((food) => `
            <button type="button" class="db-item" data-pick-food="${esc(food.id)}" role="listitem">
              <div class="db-item-main">
                <span class="db-brand">${esc(food.brand)} · ${esc(t(lang, food.species === 'cat' ? 'species_cat' : 'species_dog'))}</span>
                <strong class="db-name">${esc(getFoodDisplayName(food, lang))}</strong>
              </div>
              <span class="db-kcal num">${food.kcalPerKg} kcal/kg</span>
            </button>
          `).join('')}
        </div>
      </div>
    `;
    rootEl.hidden = false;

    const searchInput = rootEl.querySelector('#food-db-search');
    searchInput?.addEventListener('input', (e) => {
      query = e.target.value;
      const prevEnd = searchInput.selectionEnd;
      render();
      const nextInput = rootEl.querySelector('#food-db-search');
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(prevEnd, prevEnd);
      }
    });

    rootEl.querySelectorAll('[data-db-sp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        species = btn.dataset.dbSp;
        render();
      });
    });

    rootEl.querySelectorAll('[data-pick-food]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = items.find((f) => f.id === btn.dataset.pickFood);
        if (!picked) return;
        closeFn();
        onSelect({
          id: picked.id,
          name: getFoodDisplayName(picked, lang),
          kcalPerKg: picked.kcalPerKg,
          species: picked.species
        });
      });
    });
  }

  render();
}
