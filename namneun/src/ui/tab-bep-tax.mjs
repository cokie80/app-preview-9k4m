import { calculateMargin, formatKRW } from '../core/calculator.mjs';
import {
  DEEMED_VAT_TYPES,
  CARD_FEE_TIERS,
  TAX_CHECKLIST,
  calculateBepAndGoal,
  calculateDeemedInputVat,
  calculateCardFeeDiff
} from '../core/bep-tax.mjs';
import { evaluateAllPlatforms } from './calc-cards.mjs';
import { escapeHtml } from './dom.mjs';

function computeAvgProfitAtDisplayedPrices(state, targetTaxMode) {
  const { draft } = state;
  const evalRes = evaluateAllPlatforms(state);
  const valid = evalRes.entries.filter((e) => e.margin && !e.rev?.impossible);
  if (valid.length === 0) return 0;
  const sum = valid.reduce((acc, entry) => {
    const salePrice = entry.mode === 'reverse' ? entry.rev.recommendedPrice : draft.currentDeliveryPrice;
    const m = calculateMargin({
      salePrice,
      foodCost: draft.foodCost,
      packCost: draft.packCost,
      ownerCoupon: draft.ownerCoupon,
      brokerRate: entry.cfg.brokerRate,
      pgRate: entry.cfg.pgRate,
      ownerDeliveryFee: entry.cfg.ownerDeliveryFee,
      taxMode: targetTaxMode
    });
    return acc + m.netProfit;
  }, 0);
  return Math.round(sum / valid.length);
}

export function getVatAdjustedAvgProfit(state) {
  return computeAvgProfitAtDisplayedPrices(state, 'vat_adjusted');
}

export function getCashflowAvgProfit(state) {
  return computeAvgProfitAtDisplayedPrices(state, 'cashflow');
}

export function getEffectiveUnitProfit(state) {
  const bepTax = state.bepTax || {};
  if (bepTax.useAutoAvgProfit !== false) {
    // 손익분기점(BEP) 과소추정 방지를 위해 자동연동 시 일반과세 부가세 정산 후 실질 순이익을 기본 적용 (01-2 해결)
    return bepTax.autoProfitBasis === 'cashflow'
      ? getCashflowAvgProfit(state)
      : getVatAdjustedAvgProfit(state);
  }
  return Number(bepTax.manualUnitProfit) || 0;
}

export function getCardFeeReferencePrice(state) {
  const { draft } = state;
  if (draft.calcMode === 'diagnose') {
    return Math.max(0, Number(draft.currentDeliveryPrice) || 0);
  }
  const hasMenuAmount =
    (Number(draft.storePrice) || 0) > 0 ||
    (Number(draft.foodCost) || 0) > 0 ||
    (Number(draft.packCost) || 0) > 0 ||
    (draft.targetType === 'amount' && (Number(draft.targetAmount) || 0) > 0);
  if (!hasMenuAmount) return 0;
  return evaluateAllPlatforms(state).avgRecommendedPrice;
}

export function renderBepResultsHtml(state) {
  const bepTax = state.bepTax || {};
  const unitNetProfit = getEffectiveUnitProfit(state);
  const res = calculateBepAndGoal({
    monthlyRent: bepTax.monthlyRent,
    monthlyLabor: bepTax.monthlyLabor,
    monthlyUtilities: bepTax.monthlyUtilities,
    targetMonthlyProfit: bepTax.targetMonthlyProfit,
    unitNetProfit,
    operatingDays: bepTax.operatingDays
  });

  if (res.impossible) {
    return `<div class="alert-danger mt-12">${escapeHtml(res.reason)} (기준 건당 순이익: ${formatKRW(unitNetProfit)})</div>`;
  }

  const profitRatioPct = Math.max(0, 100 - res.fixedRatioPct);
  const isAuto = bepTax.useAutoAvgProfit !== false;
  const cashProfit = isAuto ? getCashflowAvgProfit(state) : 0;
  const cashBep = isAuto && cashProfit > 0
    ? calculateBepAndGoal({ ...bepTax, unitNetProfit: cashProfit })
    : null;
  const basisNoteHtml = isAuto
    ? `<p class="vat-sub-note num mt-12">기준 안내: 일반과세 부가세 납부 후 4사 평균 실질 순이익(건당 <strong>${formatKRW(unitNetProfit)}</strong>) 기준 안전 손익분기점입니다.${
        cashBep && !cashBep.impossible
          ? ` (부가세 납부 전 통장 정산 차익 건당 ${formatKRW(cashProfit)} 기준 단순 입금 본전: 월 ${cashBep.bepMonthlyOrders.toLocaleString('ko-KR')}건)`
          : ''
      }</p>`
    : '';

  const bepTitleLabel = isAuto
    ? '월 고정비 합계 · 실질 본전(BEP·부가세 반영) 주문 수'
    : '월 고정비 합계 · 본전(BEP·직접 입력 단가 기준) 주문 수';
  const goalUnitNote = isAuto
    ? `건당 부가세 반영 실질순익 ${formatKRW(res.unitNetProfit)}`
    : `직접 입력 건당 이익 ${formatKRW(res.unitNetProfit)} 기준`;

  return `
    <div class="bep-kpi-grid mt-12">
      <div class="bep-kpi-card">
        <span class="bep-kpi-label">${bepTitleLabel}</span>
        <strong class="bep-kpi-main num">월 ${res.bepMonthlyOrders.toLocaleString('ko-KR')}건</strong>
        <span class="bep-kpi-sub num">
          고정비 ${formatKRW(res.totalFixedCost)} · ${res.operatingDays}일 영업 기준 하루 <strong>${res.bepDailyOrders.toFixed(1)}건</strong>
        </span>
      </div>
      <div class="bep-kpi-card is-highlight">
        <span class="bep-kpi-label">목표 월급(${formatKRW(res.targetMonthlyProfit)}) 달성 주문 수</span>
        <strong class="bep-kpi-main num text-brand">월 ${res.goalMonthlyOrders.toLocaleString('ko-KR')}건</strong>
        <span class="bep-kpi-sub num">
          하루 <strong>${res.goalDailyOrders.toFixed(1)}건</strong> 팔아야 내 월급 도달 (${goalUnitNote})
        </span>
      </div>
    </div>
    ${basisNoteHtml}

    <div class="bep-gauge-box" aria-label="손익분기점 및 목표 월급 비중 게이지">
      <div class="bep-gauge-labels num">
        <span>고정비 본전 구간 ${res.fixedRatioPct.toFixed(0)}% (${res.bepMonthlyOrders.toLocaleString('ko-KR')}건)</span>
        <span>내 순수익 구간 ${profitRatioPct.toFixed(0)}% (+${(res.goalMonthlyOrders - res.bepMonthlyOrders).toLocaleString('ko-KR')}건)</span>
      </div>
      <div class="bep-gauge-track">
        <div class="bep-gauge-fixed" style="width:${res.fixedRatioPct.toFixed(1)}%"></div>
        <div class="bep-gauge-profit" style="width:${profitRatioPct.toFixed(1)}%"></div>
      </div>
    </div>
  `;
}

export function renderTaxResultsHtml(state) {
  const { draft, bepTax } = state;
  const unitNetProfit = getEffectiveUnitProfit(state);
  const bep = calculateBepAndGoal({ ...bepTax, unitNetProfit });
  const refOrders = !bep.impossible && bep.goalMonthlyOrders > 0 ? bep.goalMonthlyOrders : 1000;

  const deemed = calculateDeemedInputVat({
    foodCost: draft.foodCost,
    exemptRatioPct: bepTax.exemptRatioPct,
    businessType: bepTax.businessType,
    monthlyOrders: refOrders
  });

  const refSalePrice = getCardFeeReferencePrice(state);
  const cardDiff = calculateCardFeeDiff(bepTax.cardTierId, refSalePrice, refOrders);
  const priceLabel = draft.calcMode === 'diagnose' ? '현재 배달판매가' : '4사 평균 권장 배달가';

  return `
    <div class="bep-kpi-grid mt-12">
      <div class="bep-kpi-card is-highlight">
        <span class="bep-kpi-label">의제매입세액공제 부가세 절세 효과 (${deemed.type.rateText})</span>
        <strong class="bep-kpi-main num text-brand">건당 +${formatKRW(deemed.perOrderSaving)}</strong>
        <span class="bep-kpi-sub num">
          면세 원재료 ${formatKRW(deemed.exemptFoodCost)} 기준 · 월 ${refOrders.toLocaleString('ko-KR')}건 시 <strong>+${formatKRW(deemed.monthlySaving)}</strong> 절세
        </span>
      </div>
      <div class="bep-kpi-card">
        <span class="bep-kpi-label">영세·중소 카드 우대수수료 차액 (${cardDiff.tier.preferentialRate.toFixed(2)}% vs 앱 3.0%)</span>
        ${
          refSalePrice > 0
            ? `<strong class="bep-kpi-main num">건당 +${formatKRW(cardDiff.perOrderDiff)}</strong>
               <span class="bep-kpi-sub num">
                 ${priceLabel} ${formatKRW(refSalePrice)} (${cardDiff.rateGap}%p 차액) · 월 ${refOrders.toLocaleString('ko-KR')}건 기준 <strong>${formatKRW(cardDiff.monthlyDiff)}</strong> 규모
               </span>`
            : `<p class="bep-kpi-empty mt-8">가격 역산 탭에서 메뉴 금액을 입력하면 우대수수료 차액이 계산됩니다.</p>`
        }
      </div>
    </div>
  `;
}

function renderWonField(id, field, label, value, step = 100000) {
  return `
    <div class="field-group">
      <label for="${id}">${label}</label>
      <div class="input-with-unit">
        <input id="${id}" type="number" inputmode="numeric" min="0" step="${step}" value="${value}" data-beptax-field="${field}" class="num" />
        <span class="unit-label">원</span>
      </div>
    </div>
  `;
}

export function renderBepTaxTab(state) {
  const { bepTax, draft } = state;
  const autoProfit = getEffectiveUnitProfit({ ...state, bepTax: { ...bepTax, useAutoAvgProfit: true } });
  const isAuto = bepTax.useAutoAvgProfit !== false;
  const checkedSet = new Set(bepTax.checkedChecklist || []);

  return `
    <section class="panel-stack" aria-label="월 손익분기점 및 세무 절세 계산기">
      <div class="card">
        <div class="menus-top-row">
          <div>
            <h2 class="section-title">우리 매장 월 손익분기점(BEP) &amp; 목표 월급 계산기</h2>
            <p class="section-sub">고정비와 목표 순수익을 입력하면 하루 몇 건 팔아야 본전·목표 월급인지 즉시 계산합니다.</p>
          </div>
          <button type="button" class="btn ${isAuto ? 'btn-soft' : 'btn-outline'} btn-xs" data-action="toggle-bep-auto">
            ${isAuto ? `부가세 반영 실질순익 자동연동 (${formatKRW(autoProfit)})` : '직접 입력 모드'}
          </button>
        </div>

        <div class="fields-grid">
          ${renderWonField('bep-rent', 'monthlyRent', '월 임대료 (관리비 포함)', bepTax.monthlyRent)}
          ${renderWonField('bep-labor', 'monthlyLabor', '월 인건비 (직원·알바)', bepTax.monthlyLabor)}
          ${renderWonField('bep-util', 'monthlyUtilities', '월 공과금·기타 고정비 (전기·가스·세무)', bepTax.monthlyUtilities, 50000)}
          ${renderWonField('bep-goal', 'targetMonthlyProfit', '사장님 목표 월 순수익 (희망 월급)', bepTax.targetMonthlyProfit)}
          <div class="field-group">
            <label for="bep-unit-profit">기준 건당 순이익 ${isAuto ? '(부가세 반영 4사 평균 실질순익 자동)' : '(직접 입력)'}</label>
            <div class="input-with-unit">
              <input id="bep-unit-profit" type="number" inputmode="numeric" step="100" value="${isAuto ? autoProfit : bepTax.manualUnitProfit}" ${isAuto ? 'readonly' : ''} data-beptax-field="manualUnitProfit" class="num" />
              <span class="unit-label">원/건</span>
            </div>
          </div>
          <div class="field-group">
            <label for="bep-days">월 영업일수</label>
            <div class="input-with-unit">
              <input id="bep-days" type="number" inputmode="numeric" min="1" max="31" step="1" value="${bepTax.operatingDays}" data-beptax-field="operatingDays" class="num" />
              <span class="unit-label">일</span>
            </div>
          </div>
        </div>

        <div id="bep-results-region">${renderBepResultsHtml(state)}</div>
      </div>

      <div class="card">
        <h2 class="section-title">2025~2028 연장 의제매입세액공제 &amp; 카드 우대수수료 절세</h2>
        <p class="section-sub">현재 메뉴 식재료 원가(<strong class="num">${formatKRW(draft.foodCost)}</strong>) 중 면세 농·축·수산물 비중에 따른 건당 부가세 환급액을 계산합니다.</p>

        <div class="fields-grid mt-12">
          <div class="field-group">
            <label for="tax-biz-type">사업자 과세 구분 (국세청 기준)</label>
            <select id="tax-biz-type" data-beptax-select="businessType">
              ${Object.values(DEEMED_VAT_TYPES)
                .map((t) => `<option value="${t.id}" ${bepTax.businessType === t.id ? 'selected' : ''}>${escapeHtml(t.label)}</option>`)
                .join('')}
            </select>
          </div>
          <div class="field-group">
            <div class="field-label-row">
              <label for="tax-exempt-ratio">식재료 중 면세 원재료 비중 (농·축·수산)</label>
              <strong id="tax-exempt-label" class="num">${bepTax.exemptRatioPct}%</strong>
            </div>
            <input id="tax-exempt-ratio" type="range" min="0" max="100" step="5" value="${bepTax.exemptRatioPct}" data-beptax-slider="exemptRatioPct" />
          </div>
        </div>

        <div id="tax-results-region">${renderTaxResultsHtml(state)}</div>

        <div class="mt-12">
          <label class="round-unit-label" for="tax-card-tier">여신금융협회 연매출 구간별 영세·중소 신용카드 우대수수료율 (내 구간 선택)</label>
          <div class="pill-tabs mt-8" id="tax-card-tier" role="group" aria-label="영세중소 매출 구간 선택">
            ${CARD_FEE_TIERS.map(
              (tier) =>
                `<button type="button" class="pill-tab ${bepTax.cardTierId === tier.id ? 'is-active' : ''}" data-action="set-card-tier" data-tier-id="${tier.id}">${tier.revenueRange} (${tier.preferentialRate.toFixed(2)}%)</button>`
            ).join('')}
          </div>
          <div class="tax-table-wrap">
            <table class="tax-table">
              <thead><tr><th>구분 (연매출)</th><th>신용카드 우대율</th><th>배달앱 기본 PG(3.0%) 대비</th></tr></thead>
              <tbody>
                ${CARD_FEE_TIERS.map(
                  (t) => `<tr class="${bepTax.cardTierId === t.id ? 'is-active-tier' : ''}"><td>${escapeHtml(t.label)}</td><td class="num">${t.preferentialRate.toFixed(2)}%</td><td class="num text-brand">-${(t.appDefaultPgRate - t.preferentialRate).toFixed(2)}%p 차액</td></tr>`
                ).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="card">
        <h2 class="section-title">사장님 필수 절세·정산 체크리스트</h2>
        <div class="checklist-items">
          ${TAX_CHECKLIST.map(
            (item) => `<label class="checklist-item"><input type="checkbox" ${checkedSet.has(item.id) ? 'checked' : ''} data-action="toggle-tax-check" data-check-id="${item.id}" /><span><span class="checklist-title">${escapeHtml(item.title)}</span><span class="checklist-desc">${escapeHtml(item.desc)}</span></span></label>`
          ).join('')}
        </div>
        <div class="disclaimer-box mt-12">
          <p><strong>세무 면책 및 출처 안내 (2025.03 기준):</strong> 세금·수수료 계산은 참고용 추정치이며 실제 신고·가격 책정 전 각 플랫폼 정산서와 담당 세무사를 통해 확인하시기 바랍니다.</p>
          <p class="mt-8 muted">근거 출처: 음식점 의제매입세액공제 9/109 특례(조세특례제한법·국세청 공시 기준) · 영세·중소 카드 우대수수료율(금융위원회·여신금융협회 고시 기준) · 본 앱은 배달의민족·쿠팡이츠·요기요·땡겨요와 제휴·관련이 없는 독립 계산 도구입니다.</p>
        </div>
      </div>
    </section>
  `;
}
