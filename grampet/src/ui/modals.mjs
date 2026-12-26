import { t } from '../i18n/messages.mjs';
import { openBcsAssessmentModal } from './bcs-modal.mjs';
import { esc } from './dom.mjs';
import { openFoodDbPickerModal } from './food-db-modal.mjs';
import { openGuideDocumentModal } from './guide-modal.mjs';
import { openLegalDocumentModal } from './legal-modal.mjs';

export function renderProCompareTable(lang) {
  return `
    <div class="pro-compare-wrap">
      <table class="pro-compare-table">
        <thead>
          <tr>
            <th>${esc(t(lang, 'pro_cmp_col_item'))}</th>
            <th>${esc(t(lang, 'pro_cmp_col_free'))}</th>
            <th class="is-pro-col">${esc(t(lang, 'pro_cmp_col_pro'))}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>${esc(t(lang, 'pro_cmp_pets_label'))}</td>
            <td>${esc(t(lang, 'pro_cmp_pets_free'))}</td>
            <td class="is-pro-col"><strong>${esc(t(lang, 'pro_cmp_pets_pro'))}</strong></td>
          </tr>
          <tr>
            <td>${esc(t(lang, 'pro_cmp_chart_label'))}</td>
            <td>${esc(t(lang, 'pro_cmp_chart_free'))}</td>
            <td class="is-pro-col"><strong>${esc(t(lang, 'pro_cmp_chart_pro'))}</strong></td>
          </tr>
          <tr>
            <td>${esc(t(lang, 'pro_cmp_ads_label'))}</td>
            <td>${esc(t(lang, 'pro_cmp_ads_free'))}</td>
            <td class="is-pro-col"><strong>${esc(t(lang, 'pro_cmp_ads_pro'))}</strong></td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
}

export function createModalController(rootEl) {
  function close() {
    rootEl.hidden = true;
    rootEl.innerHTML = '';
  }

  rootEl.addEventListener('click', (e) => {
    if (e.target === rootEl || e.target.closest('[data-modal-close]')) {
      close();
    }
  });

  function openProModal(lang, { onSubscribe, onRestore, onOpenLegal }) {
    rootEl.innerHTML = `
      <div class="modal-panel pro-modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="card-title" style="margin-bottom:0">
          <div>
            <span class="pro-daily-pill">${esc(t(lang, 'pro_daily_cost_pill'))}</span>
            <h2 id="modal-title" style="margin:6px 0 0;font-size:1.08rem">${esc(t(lang, 'modal_pro_title'))}</h2>
          </div>
          <button type="button" class="btn btn-sm" data-modal-close>${esc(t(lang, 'modal_close'))}</button>
        </div>
        <div class="pro-value-callout">
          <strong>${esc(t(lang, 'pro_price_label'))}</strong>
          <p>${esc(t(lang, 'pro_value_hook'))}</p>
        </div>
        ${renderProCompareTable(lang)}
        <div class="input-row">
          <button type="button" class="btn btn-primary btn-pro-full" id="btn-confirm-pro">${esc(t(lang, 'modal_pro_activate'))}</button>
        </div>
        <p class="muted" style="margin:0;font-size:0.76rem;line-height:1.45">${esc(t(lang, 'pro_auto_renew_notice'))}</p>
        <div class="input-row">
          <button type="button" class="btn btn-sm" id="btn-modal-restore-pro">${esc(t(lang, 'btn_restore_purchases'))}</button>
          <button type="button" class="btn btn-sm" id="btn-modal-privacy">${esc(t(lang, 'btn_privacy_policy'))}</button>
          <button type="button" class="btn btn-sm" id="btn-modal-terms">${esc(t(lang, 'btn_terms_of_use'))}</button>
        </div>
      </div>
    `;
    rootEl.hidden = false;

    rootEl.querySelector('#btn-confirm-pro')?.addEventListener('click', () => {
      close();
      onSubscribe?.();
    });

    rootEl.querySelector('#btn-modal-restore-pro')?.addEventListener('click', () => {
      close();
      onRestore?.();
    });

    rootEl.querySelector('#btn-modal-privacy')?.addEventListener('click', () => {
      onOpenLegal?.('privacy');
    });

    rootEl.querySelector('#btn-modal-terms')?.addEventListener('click', () => {
      onOpenLegal?.('terms');
    });
  }

  function openAddPetModal(lang, onCreate) {
    rootEl.innerHTML = `
      <form class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title" id="form-add-pet">
        <h2 id="modal-title" class="card-title">${esc(t(lang, 'modal_add_pet_title'))}</h2>
        <div class="field">
          <label class="field-label" for="new-pet-name">${esc(t(lang, 'label_pet_name'))}</label>
          <input class="input" id="new-pet-name" required maxlength="24" placeholder="두부 / Momo" />
        </div>
        <div class="grid-2">
          <div class="field">
            <label class="field-label" for="new-pet-species">${esc(t(lang, 'label_species'))}</label>
            <select class="select" id="new-pet-species">
              <option value="dog">${esc(t(lang, 'species_dog'))}</option>
              <option value="cat">${esc(t(lang, 'species_cat'))}</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="new-pet-weight">${esc(t(lang, 'label_weight'))} (kg)</label>
            <input class="input num" id="new-pet-weight" type="number" step="0.1" min="0.3" max="100" value="4.5" required />
          </div>
        </div>
        <div class="input-row">
          <button type="submit" class="btn btn-primary">${esc(t(lang, 'btn_create_pet'))}</button>
          <button type="button" class="btn" data-modal-close>${esc(t(lang, 'modal_close'))}</button>
        </div>
      </form>
    `;
    rootEl.hidden = false;
    rootEl.querySelector('#form-add-pet')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = rootEl.querySelector('#new-pet-name').value.trim();
      const species = rootEl.querySelector('#new-pet-species').value;
      const weightKg = Number(rootEl.querySelector('#new-pet-weight').value);
      if (!name || !Number.isFinite(weightKg) || weightKg <= 0) return;
      close();
      onCreate({ name, species, weightKg });
    });
  }

  function openResetConfirmModal(lang, onConfirm) {
    rootEl.innerHTML = `
      <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <h2 id="modal-title" class="card-title">${esc(t(lang, 'modal_reset_title'))}</h2>
        <p class="muted">${esc(t(lang, 'modal_reset_desc'))}</p>
        <div class="input-row">
          <button type="button" class="btn btn-danger" id="btn-do-reset">${esc(t(lang, 'btn_confirm_reset'))}</button>
          <button type="button" class="btn" data-modal-close>${esc(t(lang, 'modal_close'))}</button>
        </div>
      </div>
    `;
    rootEl.hidden = false;
    rootEl.querySelector('#btn-do-reset')?.addEventListener('click', () => {
      close();
      onConfirm();
    });
  }

  function openFoodDbModal(lang, options) {
    openFoodDbPickerModal(rootEl, close, { lang, ...options });
  }

  function openBcsModal(lang, options) {
    openBcsAssessmentModal(rootEl, close, { lang, ...options });
  }

  function openLegalModal(lang, docType) {
    openLegalDocumentModal(rootEl, close, { lang, docType });
  }

  function openGuideModal(lang) {
    openGuideDocumentModal(rootEl, close, lang);
  }

  return {
    openProModal,
    openAddPetModal,
    openResetConfirmModal,
    openFoodDbModal,
    openBcsModal,
    openLegalModal,
    openGuideModal,
    close
  };
}
