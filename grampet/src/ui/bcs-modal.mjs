import {
  canApplyWeightLossFromBcs,
  evaluateBcs,
  isGrowthLifeStage,
  scoreBcsFromAnswers
} from '../core/bcs-guide.mjs';
import { t } from '../i18n/messages.mjs';
import { esc } from './dom.mjs';

const CHOICES = ['thin', 'ideal', 'over', 'obese'];

export function openBcsAssessmentModal(rootEl, closeFn, { lang, pet, onApply }) {
  const answers = { ribs: 'ideal', waist: 'ideal', tuck: 'ideal' };
  let score = pet.bcsScore || 5;

  function render() {
    const evalRes = evaluateBcs(pet.weightKg, score, pet.lifeStage);
    const isGrowth = isGrowthLifeStage(pet.lifeStage);
    const canApplyDiet = canApplyWeightLossFromBcs(evalRes.bcs, pet.lifeStage);
    const catKey = `bcs_cat_${evalRes.category}`;
    const alertClass =
      evalRes.category === 'ideal'
        ? 'alert-ok'
        : evalRes.category === 'obese' || evalRes.category === 'underweight'
          ? 'alert-danger'
          : 'alert-warn';
    const deltaText = evalRes.deltaKg > 0 ? `+${evalRes.deltaKg}` : `${evalRes.deltaKg}`;

    let guidanceHtml = '';
    if (isGrowth) {
      guidanceHtml = `<div class="alert alert-danger" id="bcs-safety-banner">${esc(t(lang, 'bcs_growth_block_warning'))}</div>`;
    } else if (evalRes.bcs <= 3) {
      guidanceHtml = `<div class="alert alert-danger" id="bcs-safety-banner">${esc(t(lang, 'bcs_underweight_block_warning'))}</div>`;
    } else if (evalRes.bcs <= 5) {
      guidanceHtml = `<div class="alert alert-ok" id="bcs-safety-banner">${esc(t(lang, 'bcs_ideal_keep_note'))}</div>`;
    }

    rootEl.innerHTML = `
      <div class="modal-panel modal-panel-lg" role="dialog" aria-modal="true" aria-labelledby="bcs-modal-title">
        <div class="card-title" style="margin-bottom:2px">
          <h2 id="bcs-modal-title" style="margin:0;font-size:1.05rem">${esc(t(lang, 'modal_bcs_title'))}</h2>
          <button type="button" class="btn btn-sm" data-modal-close>${esc(t(lang, 'modal_close'))}</button>
        </div>
        <p class="muted" style="margin:0">${esc(t(lang, 'bcs_intro'))}</p>

        ${['ribs', 'waist', 'tuck'].map((qKey) => `
          <div class="field">
            <span class="field-label">${esc(t(lang, `bcs_q_${qKey}`))}</span>
            <div class="bcs-choice-grid">
              ${CHOICES.map((opt) => `
                <button type="button" class="seg-btn bcs-choice-btn" data-bcs-q="${qKey}" data-bcs-val="${opt}" aria-pressed="${answers[qKey] === opt}">
                  ${esc(t(lang, `bcs_opt_${opt}`))}
                </button>
              `).join('')}
            </div>
          </div>
        `).join('')}

        <div class="field">
          <div class="input-row" style="justify-content:space-between">
            <label class="field-label" for="bcs-slider">${esc(t(lang, 'bcs_slider_label'))}</label>
            <strong class="num" style="color:var(--brand-primary)">BCS ${evalRes.bcs} / 9</strong>
          </div>
          <input id="bcs-slider" type="range" min="1" max="9" step="1" value="${evalRes.bcs}" class="bcs-slider" />
          <div class="bcs-scale-nums num">
            ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<span class="${n === evalRes.bcs ? 'active' : ''}">${n}</span>`).join('')}
          </div>
        </div>

        <div class="alert ${alertClass}">
          <div><strong>BCS ${evalRes.bcs}/9 · ${esc(t(lang, catKey))}</strong></div>
          ${!isGrowth ? `<div class="num" style="margin-top:4px">${esc(t(lang, 'bcs_ideal_weight_result', { ideal: evalRes.idealWeightKg, delta: deltaText }))}</div>` : ''}
        </div>

        ${guidanceHtml}

        ${canApplyDiet ? `
          <div class="input-row">
            <button type="button" class="btn btn-primary" id="btn-apply-bcs" style="flex:1">
              ${esc(t(lang, 'btn_apply_bcs_diet'))}
            </button>
          </div>
        ` : ''}

        <p class="muted" style="margin:0">${esc(t(lang, 'bcs_vet_disclaimer'))}</p>
      </div>
    `;
    rootEl.hidden = false;

    rootEl.querySelectorAll('[data-bcs-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        answers[btn.dataset.bcsQ] = btn.dataset.bcsVal;
        score = scoreBcsFromAnswers(answers);
        render();
      });
    });

    rootEl.querySelector('#bcs-slider')?.addEventListener('input', (e) => {
      score = Number(e.target.value);
      render();
    });

    rootEl.querySelector('#btn-apply-bcs')?.addEventListener('click', () => {
      if (!canApplyWeightLossFromBcs(evalRes.bcs, pet.lifeStage)) return;
      closeFn();
      onApply(evalRes);
    });
  }

  render();
}
