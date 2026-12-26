import {
  PLATFORM_ORDER,
  PLATFORM_META,
  calculateMargin,
  reverseCalculatePrice,
  isUnrealisticRecommendedPrice,
  diagnoseMarginStatus,
  computeCostBreakdown,
  formatKRW
} from '../core/calculator.mjs';
import { escapeHtml } from './dom.mjs';

export function evaluateAllPlatforms(state) {
  const { draft, settings } = state;
  const isReverse = draft.calcMode === 'reverse';
  const entries = PLATFORM_ORDER.map((pid) => {
    const meta = PLATFORM_META[pid];
    const cfg = settings.platforms[pid];
    if (isReverse) {
      const rev = reverseCalculatePrice({
        targetType: draft.targetType,
        targetAmount: draft.targetAmount,
        targetRate: draft.targetRate,
        foodCost: draft.foodCost,
        packCost: draft.packCost,
        ownerCoupon: draft.ownerCoupon,
        brokerRate: cfg.brokerRate,
        pgRate: cfg.pgRate,
        ownerDeliveryFee: cfg.ownerDeliveryFee,
        taxMode: settings.taxMode,
        roundUnit: settings.roundUnit
      });
      return { pid, meta, cfg, mode: 'reverse', rev, margin: rev.margin };
    }
    const margin = calculateMargin({
      salePrice: draft.currentDeliveryPrice,
      foodCost: draft.foodCost,
      packCost: draft.packCost,
      ownerCoupon: draft.ownerCoupon,
      brokerRate: cfg.brokerRate,
      pgRate: cfg.pgRate,
      ownerDeliveryFee: cfg.ownerDeliveryFee,
      taxMode: settings.taxMode
    });
    return { pid, meta, cfg, mode: 'diagnose', rev: null, margin };
  });

  const valid = entries.filter((e) => e.margin && !e.rev?.impossible);
  let best = null;
  let worst = null;

  if (valid.length > 0) {
    const sorted = [...valid].sort((a, b) => {
      if (isReverse) {
        if (a.rev.recommendedPrice !== b.rev.recommendedPrice) {
          return a.rev.recommendedPrice - b.rev.recommendedPrice;
        }
        return b.margin.netProfit - a.margin.netProfit;
      }
      return b.margin.netProfit - a.margin.netProfit;
    });
    best = sorted[0];
    worst = sorted[sorted.length - 1];
  }

  const priceGap =
    isReverse && best?.rev && worst?.rev
      ? Math.max(0, worst.rev.recommendedPrice - best.rev.recommendedPrice)
      : 0;
  const profitGap =
    best && worst ? Math.max(0, best.margin.netProfit - worst.margin.netProfit) : 0;
  const avgNetProfit =
    valid.length > 0
      ? Math.round(valid.reduce((sum, e) => sum + e.margin.netProfit, 0) / valid.length)
      : 0;
  const avgRecommendedPrice =
    isReverse
      ? valid.length > 0
        ? Math.round(valid.reduce((sum, e) => sum + e.rev.recommendedPrice, 0) / valid.length)
        : 0
      : Math.max(0, Number(draft.currentDeliveryPrice) || 0);

  return { entries, best, worst, priceGap, profitGap, avgNetProfit, avgRecommendedPrice };
}

export function buildKakaoSummary(state) {
  const { draft, settings } = state;
  const isCashflow = settings?.taxMode === 'cashflow';
  const evalRes = evaluateAllPlatforms(state);
  const lines = [
    `[남는배달] ${draft.menuName || '메뉴'} 4사 가격 계산`,
    `• 매장가 ${formatKRW(draft.storePrice)} / 원가+포장 ${formatKRW((Number(draft.foodCost) || 0) + (Number(draft.packCost) || 0))}`
  ];
  if (draft.ownerCoupon > 0) lines.push(`• 사장님 쿠폰 ${formatKRW(draft.ownerCoupon)}`);
  if (draft.calcMode === 'reverse') {
    const amountBasis = isCashflow ? '목표 통장차익(부가세전)' : '목표 실질순수익(부가세후)';
    const goalText =
      draft.targetType === 'amount'
        ? `${amountBasis} ${formatKRW(draft.targetAmount)}`
        : `목표 마진율 ${draft.targetRate}% (${isCashflow ? '부가세전' : '부가세후'})`;
    lines.push(`• 기준: ${goalText}`);
  } else {
    lines.push(`• 현재 배달가 ${formatKRW(draft.currentDeliveryPrice)} 진단`);
  }
  for (const item of evalRes.entries) {
    if (item.rev?.impossible) {
      lines.push(`- ${item.meta.name}: 역산 불가 (${item.rev.reason})`);
      continue;
    }
    const saleForVat = item.mode === 'reverse' ? item.rev.recommendedPrice : draft.currentDeliveryPrice;
    const vatNet = isCashflow
      ? calculateMargin({
          salePrice: saleForVat,
          foodCost: draft.foodCost,
          packCost: draft.packCost,
          ownerCoupon: draft.ownerCoupon,
          brokerRate: item.cfg.brokerRate,
          pgRate: item.cfg.pgRate,
          ownerDeliveryFee: item.cfg.ownerDeliveryFee,
          taxMode: 'vat_adjusted'
        }).netProfit
      : item.margin.netProfit;

    if (item.mode === 'reverse') {
      lines.push(
        isCashflow
          ? `- ${item.meta.name}: 권장가 ${formatKRW(item.rev.recommendedPrice)} (통장차익[부가세전] ${formatKRW(item.margin.netProfit)} · 부가세반영 실질순익 ${formatKRW(vatNet)})`
          : `- ${item.meta.name}: 권장가 ${formatKRW(item.rev.recommendedPrice)} (실질순익[부가세후] ${formatKRW(item.margin.netProfit)} · ${item.margin.marginRate.toFixed(1)}%)`
      );
    } else {
      lines.push(
        isCashflow
          ? `- ${item.meta.name}: 통장차익[부가세전] ${formatKRW(item.margin.netProfit)} (${item.margin.marginRate.toFixed(1)}%) · 부가세반영 실질순익 ${formatKRW(vatNet)}`
          : `- ${item.meta.name}: 실질순익[부가세후] ${formatKRW(item.margin.netProfit)} (${item.margin.marginRate.toFixed(1)}%)`
      );
    }
  }
  if (evalRes.best && evalRes.worst) {
    if (draft.calcMode === 'reverse' && evalRes.priceGap > 0) {
      lines.push(
        `★ 최저 판매가 1위: ${evalRes.best.meta.name} (최고가 앱 ${evalRes.worst.meta.name} 대비 -${formatKRW(evalRes.priceGap)} 저렴)`
      );
    } else if (draft.calcMode !== 'reverse' && evalRes.profitGap > 0) {
      const basisTag = isCashflow ? '통장차익(부가세전)' : '실질순수익(부가세후)';
      lines.push(
        `★ 최고 ${basisTag} 1위: ${evalRes.best.meta.name} (최저 수익 앱 ${evalRes.worst.meta.name} 대비 건당 +${formatKRW(evalRes.profitGap)} 더 남음${isCashflow ? ' · 부가세전' : ''})`
      );
    }
  }
  return lines.join('\n');
}

export function renderStackedBarHtml(margin, compact = false) {
  const bd = computeCostBreakdown(margin);
  if (!bd.items.length) return '';
  const segs = bd.items
    .filter((i) => i.barWidthPct > 0)
    .map(
      (i) =>
        `<span class="stacked-seg" style="width:${i.barWidthPct.toFixed(2)}%;background:${i.color}" title="${i.label} ${i.pctOfSale.toFixed(1)}%"></span>`
    )
    .join('');
  const legend = bd.items
    .map((i) => {
      const pctText = `${i.pctOfSale.toFixed(1)}%`;
      const negCls = i.key === 'profit' && i.amount <= 0 ? 'text-danger' : '';
      return `<span class="legend-item ${negCls}"><span class="legend-dot" style="background:${i.color}"></span><span>${i.label} <strong class="num">${pctText}</strong></span></span>`;
    })
    .join('');
  return `
    <div class="stacked-bar-wrap" aria-label="판매가 구성 비율">
      <div class="stacked-bar-track ${compact ? 'is-compact' : ''}">${segs}</div>
      <div class="stacked-legend ${compact ? 'card-legend' : ''}">${legend}</div>
    </div>`;
}

export function renderInsightSummaryHtml(evalRes) {
  if (!evalRes.best) return '';
  const { best, worst, priceGap, profitGap } = evalRes;
  const isReverse = best.mode === 'reverse';
  const sale = isReverse ? best.rev.recommendedPrice : best.margin.salePrice;
  const winnerTitle = isReverse
    ? `최저 판매가 1위 · ${best.meta.name}`
    : `최고 순수익 1위 · ${best.meta.name}`;
  const gapPill = isReverse
    ? priceGap > 0
      ? `최고가 앱 대비 -${formatKRW(priceGap)} 저렴`
      : '4사 권장 판매가 동일'
    : profitGap > 0
      ? `최저 수익 앱 대비 건당 +${formatKRW(profitGap)} 더 남음`
      : '4사 동일 순수익';

  return `
    <div class="insight-summary-card">
      <div class="insight-top-row">
        <span class="insight-winner-badge">${winnerTitle}</span>
        <span class="insight-gap-pill num">${gapPill}</span>
      </div>
      <p class="insight-sub num">
        판매가 ${formatKRW(sale)} 해부 — ${best.margin.taxMode === 'cashflow' ? '통장 정산 차익(부가세 전)' : '실질 순이익'} ${formatKRW(best.margin.netProfit)} (${best.margin.marginRate.toFixed(1)}%)
        ${worst && worst.pid !== best.pid ? ` · ${isReverse ? `최고가 ${worst.meta.name}` : `최저 수익 ${worst.meta.name}`} 비교` : ''}
      </p>
      ${renderStackedBarHtml(best.margin, false)}
    </div>`;
}

export function renderPlatformCard(item, state, evalRes) {
  const { draft, settings } = state;
  const { pid, meta, cfg, rev, margin } = item;
  const isBest = evalRes.best?.pid === pid;
  const isCashflow = settings.taxMode === 'cashflow';
  const rateInfo = `중개 ${cfg.brokerRate}% · 결제 ${cfg.pgRate}% · 배달비 ${formatKRW(cfg.ownerDeliveryFee)}`;

  if (item.mode === 'reverse' && rev?.impossible) {
    return `
      <article class="platform-card is-error">
        <div class="platform-card-head"><div><span class="platform-dot" style="background:${meta.badgeColor}"></span><strong>${meta.name}</strong><span class="platform-tier">${escapeHtml(cfg.label || '사용자 지정')}</span></div></div>
        <p class="rate-line">${rateInfo}</p>
        <div class="alert-danger">${escapeHtml(rev.reason)}</div>
      </article>`;
  }

  const saleForVat = item.mode === 'reverse' ? rev.recommendedPrice : draft.currentDeliveryPrice;
  const vatSubHtml = isCashflow
    ? `<p class="vat-sub-note num">일반과세 부가세 정산 반영 시 실질 순이익: <strong>${formatKRW(
        calculateMargin({
          salePrice: saleForVat,
          foodCost: draft.foodCost,
          packCost: draft.packCost,
          ownerCoupon: draft.ownerCoupon,
          brokerRate: cfg.brokerRate,
          pgRate: cfg.pgRate,
          ownerDeliveryFee: cfg.ownerDeliveryFee,
          taxMode: 'vat_adjusted'
        }).netProfit
      )}</strong></p>`
    : '';

  if (item.mode === 'reverse') {
    const diff = rev.recommendedPrice - (Number(draft.storePrice) || 0);
    const diffText = diff >= 0 ? `매장가 대비 +${formatKRW(diff)}` : `매장가 대비 ${formatKRW(diff)}`;
    const bestGapHtml =
      isBest && evalRes.priceGap > 0
        ? `<div class="best-gap-note num">최고가 앱(${evalRes.worst.meta.name}) 대비 -${formatKRW(evalRes.priceGap)} 저렴</div>`
        : '';
    const highWarnHtml = isUnrealisticRecommendedPrice({
      recommendedPrice: rev.recommendedPrice,
      storePrice: draft.storePrice,
      foodCost: draft.foodCost,
      packCost: draft.packCost
    })
      ? `<div class="alert-warn mt-8">주의: 목표 마진율이 수수료 한계에 가까워 권장 판매가가 매장가 대비 과도하게 높습니다. 목표 마진율을 낮춰 보세요.</div>`
      : '';

    return `
      <article class="platform-card ${isBest ? 'is-best' : ''}">
        <div class="platform-card-head">
          <div><span class="platform-dot" style="background:${meta.badgeColor}"></span><strong>${meta.name}</strong><span class="platform-tier">${escapeHtml(cfg.label || '사용자 지정')}</span></div>
          <div class="pill-tabs">
            ${isBest ? `<span class="pill pill-best">최저 판매가 1위</span>` : ''}
            <span class="pill pill-neutral num">${diffText}</span>
          </div>
        </div>
        <p class="rate-line">${rateInfo}</p>
        ${bestGapHtml}
        <div class="price-hero">
          <span class="price-hero-label">권장 배달판매가</span>
          <strong class="price-hero-value num">${formatKRW(rev.recommendedPrice)}</strong>
          <span class="price-hero-rate num">${isCashflow ? '통장 정산 차익 (매출 부가세 납부 전)' : '예상 건당 순수익 (부가세 정산 후)'}: <strong class="text-brand">+${formatKRW(margin.netProfit)}</strong> (${margin.marginRate.toFixed(1)}%)</span>
        </div>
        ${highWarnHtml}
        ${vatSubHtml}
        <details class="card-detail-fold" ${isBest ? 'open' : ''}>
          <summary>수수료·배달비 차감 내역</summary>
          ${renderStackedBarHtml(margin, true)}
          <dl class="breakdown-list">
            <div><dt>${isCashflow ? '통장 정산 입금액' : '부가세 정산 후 정산액'}</dt><dd class="num">${formatKRW(margin.payout)}</dd></div>
            <div><dt>수수료 합계</dt><dd class="num">-${formatKRW(margin.feeTotal)}</dd></div>
            <div><dt>점주 배달비</dt><dd class="num">-${formatKRW(margin.deliveryTotal)}</dd></div>
          </dl>
        </details>
      </article>`;
  }

  const status = diagnoseMarginStatus(margin);
  const diagBestHtml =
    isBest && evalRes.profitGap > 0
      ? `<div class="best-gap-note num">최저 수익 앱(${evalRes.worst.meta.name}) 대비 건당 +${formatKRW(evalRes.profitGap)} 더 남음</div>`
      : '';

  return `
    <article class="platform-card ${isBest ? 'is-best' : ''}">
      <div class="platform-card-head">
        <div><span class="platform-dot" style="background:${meta.badgeColor}"></span><strong>${meta.name}</strong><span class="platform-tier">${escapeHtml(cfg.label || '사용자 지정')}</span></div>
        <div class="pill-tabs">
          ${isBest ? `<span class="pill pill-best">최고 순수익 1위</span>` : ''}
          <span class="pill pill-${status.level}">${status.label}</span>
        </div>
      </div>
      <p class="rate-line">${rateInfo}</p>
      ${diagBestHtml}
      <div class="price-hero">
        <span class="price-hero-label">${isCashflow ? '통장 정산 차익 (매출 부가세 납부 전)' : '예상 건당 순수익 (부가세 정산 후)'}</span>
        <strong class="price-hero-value num ${margin.netProfit <= 0 ? 'text-danger' : 'text-brand'}">${formatKRW(margin.netProfit)}</strong>
        <span class="price-hero-rate num">마진율 ${margin.marginRate.toFixed(1)}%</span>
      </div>
      ${vatSubHtml}
      <details class="card-detail-fold" ${isBest ? 'open' : ''}>
        <summary>수수료·배달비 차감 내역</summary>
        ${renderStackedBarHtml(margin, true)}
        <dl class="breakdown-list">
          <div><dt>통장 정산 입금액</dt><dd class="num">${formatKRW(margin.bankPayout)}</dd></div>
          <div><dt>수수료 합계</dt><dd class="num">-${formatKRW(margin.feeTotal)}</dd></div>
          <div><dt>점주 배달비</dt><dd class="num">-${formatKRW(margin.deliveryTotal)}</dd></div>
          <div><dt>원가·포장비</dt><dd class="num">-${formatKRW(margin.foodCost + margin.packCost)}</dd></div>
        </dl>
      </details>
    </article>`;
}
