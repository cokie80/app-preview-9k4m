import { formatKRW } from '../core/calculator.mjs';
import {
  INDUSTRY_ORDER,
  INDUSTRY_BENCHMARKS,
  evaluateIndustryCostRatio
} from '../data/industry-benchmarks.mjs';
import { escapeHtml } from './dom.mjs';
import {
  evaluateAllPlatforms,
  buildKakaoSummary,
  renderInsightSummaryHtml,
  renderPlatformCard
} from './calc-cards.mjs';

export { buildKakaoSummary, evaluateAllPlatforms };

export function getStoreNetMargin(draft) {
  return Math.max(
    0,
    (Number(draft.storePrice) || 0) - (Number(draft.foodCost) || 0) - (Number(draft.packCost) || 0)
  );
}

export function renderIndustryDiagnosisHtml(draft) {
  const diag = evaluateIndustryCostRatio(
    draft.industryId || 'cafe',
    draft.storePrice,
    draft.foodCost,
    draft.packCost
  );
  const pillCls =
    diag.level === 'safe'
      ? 'pill-safe'
      : diag.level === 'warn'
        ? 'pill-warn'
        : diag.level === 'danger'
          ? 'pill-danger'
          : 'pill-neutral';

  return `
    <div class="industry-banner is-${diag.level}">
      <span class="industry-diag-text">
        <strong class="num">현재 원가율 ${diag.costRatio.toFixed(1)}%</strong> · ${escapeHtml(diag.message)}
      </span>
      <span class="pill ${pillCls}">${escapeHtml(diag.badgeLabel)} (평균 ${diag.avgRate}%)</span>
    </div>
    <p class="source-caption">통계 참고: 농림축산식품부·한국농촌경제연구원 외식업체 경영실태조사 업종별 평균 식재료비 비율</p>
  `;
}

export function renderCalculatorResultsHtml(state) {
  const { draft, settings } = state;
  const evalRes = evaluateAllPlatforms(state);
  const taxNote =
    settings.taxMode === 'vat_adjusted'
      ? '일반과세 부가세 매입공제 정산 반영 기준'
      : '통장 실입금액 기준 — 통장 정산 차익 (매출 부가세 납부 전 · 수수료·배달비 부가세 10% 포함)';

  const heading =
    draft.calcMode === 'reverse'
      ? draft.targetType === 'amount'
        ? `매장처럼 <span class="num text-brand">${formatKRW(draft.targetAmount)}</span> 남기려면?`
        : `배달가 기준 <span class="num text-brand">${draft.targetRate}%</span> 마진 남기려면?`
      : `현재 배달가 <span class="num text-brand">${formatKRW(draft.currentDeliveryPrice)}</span> 수익 진단`;

  return `
    <div class="results-header">
      <div>
        <h2 class="results-title">${heading}</h2>
        <p class="results-sub">${taxNote}</p>
      </div>
      <div class="results-actions">
        <button type="button" class="btn btn-outline btn-sm" data-action="copy-kakao">카톡 요약 복사</button>
        <button type="button" class="btn btn-primary btn-sm" data-action="save-menu">내 메뉴판 저장</button>
      </div>
    </div>
    ${renderInsightSummaryHtml(evalRes)}
    <div class="platform-grid">
      ${evalRes.entries.map((item) => renderPlatformCard(item, state, evalRes)).join('')}
    </div>
    ${
      !state.monetization?.isPro
        ? `<div class="pro-calc-upsell mt-12">
             <div>
               <strong>우리 가게 전 메뉴도 마진이 남고 있을까요?</strong>
               <p>전 메뉴 무제한 저장 · 식재료·배달비 인상 손익 동시 계산 · 4사 정산 CSV 엑셀 내보내기</p>
             </div>
             <button type="button" class="btn btn-primary btn-sm" data-action="open-pro-modal">하루 97원 PRO 보기</button>
           </div>`
        : ''
    }
  `;
}

function renderSliderField({ id, field, label, value, min, max, step, unit = '원', extraBtnHtml = '' }) {
  return `
    <div class="field-group">
      <div class="field-label-row">
        <div class="field-label-inline">
          <label for="${id}">${label}</label>
          ${extraBtnHtml}
        </div>
        <div class="input-with-unit">
          <input id="${id}" type="number" inputmode="numeric" min="0" step="${step}" value="${value}" data-draft-field="${field}" class="num input-compact" />
          <span class="unit-label">${unit}</span>
        </div>
      </div>
      <input type="range" min="${min}" max="${max}" step="${step}" value="${Math.min(max, Math.max(min, value))}" data-draft-slider="${field}" aria-label="${label} 슬라이더" />
    </div>
  `;
}

export function renderCalculatorTab(state) {
  const { draft, settings } = state;
  const storeNet = getStoreNetMargin(draft);
  const currentIndustry = draft.industryId || 'cafe';
  const hasAdvancedValues = (Number(draft.ownerCoupon) || 0) > 0 || settings.roundUnit !== 100;

  return `
    <section class="panel-stack" aria-label="가격 역산 및 마진 비교">
      <div class="quick-howto-strip">
        <span>① 원가·포장비 입력 ➔ ② 남길 마진 확인 ➔ ③ 아래 4사 권장가 완료</span>
        <button type="button" class="btn btn-outline btn-xs" data-action="open-guide">쉬운 사용법</button>
      </div>

      <div class="card">
        <div class="segmented" role="group" aria-label="계산 방식 선택">
          <button type="button" class="seg-btn ${draft.calcMode === 'reverse' ? 'is-active' : ''}" data-action="set-calc-mode" data-mode="reverse">얼마에 팔지 계산 (역산)</button>
          <button type="button" class="seg-btn ${draft.calcMode === 'diagnose' ? 'is-active' : ''}" data-action="set-calc-mode" data-mode="diagnose">지금 배달가 마진 진단</button>
        </div>

        <div class="fields-grid">
          ${renderSliderField({ id: 'calc-store-price', field: 'storePrice', label: '1. 매장 판매가', value: draft.storePrice, min: 0, max: 50000, step: 100 })}
          ${renderSliderField({ id: 'calc-food-cost', field: 'foodCost', label: '2. 식재료 원가', value: draft.foodCost, min: 0, max: 30000, step: 100 })}
          ${renderSliderField({
            id: 'calc-pack-cost',
            field: 'packCost',
            label: '3. 포장·용기비',
            value: draft.packCost,
            min: 0,
            max: 5000,
            step: 50,
            extraBtnHtml: `<button type="button" class="btn btn-soft btn-xs" data-action="open-packaging-modal">용기 골라서 합산</button>`
          })}
        </div>

        <div id="industry-diag-region">
          ${renderIndustryDiagnosisHtml(draft)}
        </div>

        ${
          draft.calcMode === 'reverse'
            ? `
            <div class="target-box">
              <div class="target-box-head">
                <div class="pill-tabs" role="group" aria-label="목표 기준 선택">
                  <button type="button" class="pill-tab ${draft.targetType === 'amount' ? 'is-active' : ''}" data-action="set-target-type" data-target="amount">남길 금액(원)</button>
                  <button type="button" class="pill-tab ${draft.targetType === 'rate' ? 'is-active' : ''}" data-action="set-target-type" data-target="rate">남길 비율(%)</button>
                </div>
                <button type="button" class="btn btn-soft btn-xs" data-action="sync-store-target">
                  매장 순이익(<span id="store-margin-hint" class="num">${formatKRW(storeNet)}</span>) 그대로 맞추기
                </button>
              </div>
              ${
                draft.targetType === 'amount'
                  ? renderSliderField({
                      id: 'calc-target-amount',
                      field: 'targetAmount',
                      label: settings.taxMode === 'cashflow' ? '목표 건당 통장차익 (부가세 전)' : '목표 건당 실질순수익 (부가세 후)',
                      value: draft.targetAmount,
                      min: 0,
                      max: 30000,
                      step: 100
                    })
                  : renderSliderField({
                      id: 'calc-target-rate',
                      field: 'targetRate',
                      label: settings.taxMode === 'cashflow' ? '목표 마진율 (부가세 전)' : '목표 실질 순마진율 (부가세 후)',
                      value: draft.targetRate,
                      min: 5,
                      max: 55,
                      step: 1,
                      unit: '%'
                    })
              }
            </div>
          `
            : `
            <div class="target-box">
              ${renderSliderField({ id: 'calc-current-delivery', field: 'currentDeliveryPrice', label: '현재 배달앱 판매가', value: draft.currentDeliveryPrice, min: 0, max: 60000, step: 100 })}
            </div>
          `
        }

        <details class="easy-fold" ${hasAdvancedValues ? 'open' : ''}>
          <summary>세부 옵션 설정 (메뉴 이름 · 업종 변경 · 쿠폰 할인 · 올림 단위)</summary>
          <div class="easy-fold-body">
            <div class="fields-grid" style="margin-top:0">
              <div class="field-group">
                <label for="calc-menu-name">메뉴 이름 (저장·공유용)</label>
                <input id="calc-menu-name" type="text" maxlength="40" placeholder="예: 아메리카노+소금빵 세트" value="${escapeHtml(draft.menuName)}" data-draft-text="menuName" />
              </div>
              <div class="field-group">
                <label for="calc-industry">내 매장 업종 (평균 원가율 비교 기준)</label>
                <select id="calc-industry" data-draft-industry>
                  ${INDUSTRY_ORDER.map((id) => {
                    const b = INDUSTRY_BENCHMARKS[id];
                    return `<option value="${id}" ${currentIndustry === id ? 'selected' : ''}>${escapeHtml(b.name)} (평균 ${b.avgRate}%)</option>`;
                  }).join('')}
                </select>
              </div>
            </div>
            <div class="mt-12">
              ${renderSliderField({ id: 'calc-coupon', field: 'ownerCoupon', label: '사장님 부담 할인 쿠폰', value: draft.ownerCoupon, min: 0, max: 10000, step: 100 })}
            </div>
            ${
              draft.calcMode === 'reverse'
                ? `
                <div class="round-unit-row mt-12">
                  <span class="round-unit-label">권장 판매가 올림 단위</span>
                  <div class="pill-tabs" role="group" aria-label="권장가 올림 단위">
                    ${[10, 100, 500]
                      .map(
                        (u) =>
                          `<button type="button" class="pill-tab ${settings.roundUnit === u ? 'is-active' : ''}" data-action="set-round-unit" data-unit="${u}">${u}원</button>`
                      )
                      .join('')}
                  </div>
                </div>`
                : ''
            }
          </div>
        </details>
      </div>

      <div id="calc-results-region">
        ${renderCalculatorResultsHtml(state)}
      </div>
    </section>
  `;
}
