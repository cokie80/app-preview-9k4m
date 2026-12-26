import {
  PRICING_PLANS,
  isProActive,
  triggerInAppPurchase,
  triggerRestorePurchases,
  triggerRewardedVideoAd
} from '../services/monetization.mjs';
import { escapeHtml, formatDateShort, showToast } from './dom.mjs';
import { openLegalModal } from './legal-modal.mjs';

function renderCompareTableHtml() {
  return `
    <div class="pro-compare-wrap" aria-label="무료 플랜과 PRO 합격 혜택 비교">
      <table class="pro-compare-table">
        <thead>
          <tr>
            <th>학습 혜택</th>
            <th>무료</th>
            <th class="is-pro-col">PRO · 합격패스</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>기출·모범답변</td>
            <td>기본 18문항</td>
            <td class="is-pro-col"><strong>심화 포함 48문항 전체</strong></td>
          </tr>
          <tr>
            <td>실전 모의면접</td>
            <td>하루 1회</td>
            <td class="is-pro-col"><strong>시험일까지 무제한</strong></td>
          </tr>
          <tr>
            <td>출퇴근 오디오북</td>
            <td>단건 듣기</td>
            <td class="is-pro-col"><strong>영역별 연속 자동 재생</strong></td>
          </tr>
          <tr>
            <td>화면 광고</td>
            <td>노출</td>
            <td class="is-pro-col"><strong>100% 광고 완전 제거</strong></td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
}

export function openProModal(ctx, reasonMessage = '') {
  const backdrop = document.getElementById('pro-modal');
  const body = document.getElementById('pro-modal-body');
  if (!backdrop || !body) return;

  const isPro = isProActive(ctx.state);
  const sub = ctx.state.subscription;
  const expiresNotice = isPro && sub?.expiresAt
    ? `현재 이용권 만료 예정: ${formatDateShort(new Date(sub.expiresAt).toISOString())}`
    : '';
  // 수험생 구매 전환 최우선 상품(90일 비갱신 합격패스)을 상단에 대표 배치
  const orderedPlans = [PRICING_PLANS.season_pass, PRICING_PLANS.monthly];

  body.innerHTML = `
    <div class="section-head">
      <div>
        <span class="plan-save-pill">하루 약 88원 · 자동결제 걱정 없는 합격 준비</span>
        <h2 id="pro-modal-title" class="section-title" style="margin-top:6px;">구술패스 PRO · 무료 해금</h2>
        <p class="section-desc">${escapeHtml(reasonMessage || '심화·돌발 기출 30문항(총 48문항)과 출퇴근 연속 오디오북으로 1년 1회 실기·구술 시험을 한 번에 끝내세요.')}</p>
        ${expiresNotice ? `<p class="section-desc tabular-nums" style="color:var(--brand-primary); font-weight:700;">${escapeHtml(expiresNotice)}</p>` : ''}
      </div>
      <button type="button" class="btn btn--sm" data-modal-close aria-label="창 닫기">닫기</button>
    </div>

    <div id="pro-modal-error" class="alert-box" role="alert" style="margin-bottom:12px;" hidden></div>

    ${renderCompareTableHtml()}

    <div class="stack-list" style="margin-top:12px;">
      ${orderedPlans.map((plan) => {
        const isFeatured = plan.id === 'season_pass';
        return `
          <div class="card ${isFeatured ? 'plan-card--featured' : ''}" style="padding:14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <strong>${escapeHtml(plan.title)}</strong>
              <span class="badge ${isFeatured ? 'badge--pass' : 'badge--brand'}">${escapeHtml(plan.badge)}</span>
            </div>
            ${isFeatured ? `
              <div class="plan-value-highlight tabular-nums">
                하루 약 88원꼴 · 월간 3개월(14,700원) 대비 <strong>6,800원(46%) 절약</strong> · 자동결제 없음
              </div>
            ` : ''}
            <p class="section-desc" style="margin:6px 0 10px;">${escapeHtml(plan.description)}</p>
            <button type="button" class="btn btn--primary btn--block" data-buy-plan="${escapeHtml(plan.id)}" data-default-label="${escapeHtml(plan.priceLabel)} 시작하기" ${isPro ? 'disabled' : ''}>
              ${isPro ? '현재 PRO 이용 중' : `${escapeHtml(plan.priceLabel)} 시작하기`}
            </button>
            <p class="section-desc" style="margin:8px 0 0; font-size:0.74rem; line-height:1.45; color:var(--text-muted);">
              ${escapeHtml(plan.legalNotice)}
            </p>
          </div>
        `;
      }).join('')}
    </div>

    ${!isPro ? `
      <div class="card card--highlight" style="margin-top:12px; padding:13px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:4px;">
          <strong style="font-size:0.9rem;">먼저 하루 무료로 체험해 보고 싶다면?</strong>
          <span class="badge badge--brand">당일 해금</span>
        </div>
        <p class="section-desc" style="margin-bottom:8px;">짧은 광고 시청 시 오늘 모의면접 <strong>+2회</strong>와 <strong>48문항 전체</strong>가 즉시 열립니다.</p>
        <button type="button" id="btn-watch-rewarded-ad" class="btn btn--soft btn--block">보상형 광고 보고 오늘 +2회 &amp; 48문항 열기</button>
      </div>
    ` : ''}

    <div style="margin-top:14px; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
      <button type="button" id="btn-restore-pro-modal" class="btn btn--sm">구매 내역 복원</button>
      <div class="legal-link-row">
        <button type="button" class="link-btn" data-pro-legal="privacy">개인정보 처리방침</button>
        <span aria-hidden="true">·</span>
        <button type="button" class="link-btn" data-pro-legal="terms">이용약관</button>
      </div>
    </div>
  `;

  backdrop.hidden = false;
  const errorBox = body.querySelector('#pro-modal-error');
  const setModalError = (msg) => {
    if (!errorBox) return;
    errorBox.hidden = !msg;
    errorBox.textContent = msg || '';
  };

  body.querySelector('[data-modal-close]')?.addEventListener('click', closeProModal);
  body.querySelectorAll('[data-pro-legal]').forEach((btn) => {
    btn.addEventListener('click', () => openLegalModal(btn.getAttribute('data-pro-legal')));
  });

  const adBtn = body.querySelector('#btn-watch-rewarded-ad');
  adBtn?.addEventListener('click', async () => {
    const prevText = adBtn.textContent;
    setModalError('');
    adBtn.disabled = true;
    adBtn.textContent = '광고 불러오는 중...';
    try {
      const res = await triggerRewardedVideoAd();
      if (res?.rewarded) {
        ctx.grantRewardedAd();
        closeProModal();
        showToast('오늘 모의면접 +2회와 48문항 전체가 열렸습니다.');
        return;
      }
      const msg = res?.message || '광고를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';
      setModalError(msg);
      showToast(msg);
    } catch (err) {
      const msg = err?.message || '광고 호출 중 오류가 발생했습니다. 네트워크를 확인해 주세요.';
      setModalError(msg);
      showToast(msg);
    } finally {
      adBtn.disabled = false;
      adBtn.textContent = prevText;
    }
  });

  body.querySelectorAll('[data-buy-plan]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const planId = btn.getAttribute('data-buy-plan');
      const defaultLabel = btn.getAttribute('data-default-label') || '구매하기';
      setModalError('');
      btn.disabled = true;
      btn.textContent = '스토어 결제 확인 중...';
      try {
        const res = await triggerInAppPurchase(planId);
        if (res?.ok) {
          ctx.activatePro(res.planType, { purchasedAt: res.purchasedAt, expiresAt: res.expiresAt });
          closeProModal();
          showToast('구술패스 PRO 이용권이 활성화되었습니다.');
          return;
        }
        const msg = res?.message || '결제를 완료하지 못했습니다. 다시 시도해 주세요.';
        setModalError(msg);
        showToast(msg);
      } catch (err) {
        const msg = err?.message || '결제 처리 중 오류가 발생했습니다.';
        setModalError(msg);
        showToast(msg);
      } finally {
        if (!isProActive(ctx.state)) {
          btn.disabled = false;
          btn.textContent = defaultLabel;
        }
      }
    });
  });

  const restoreBtn = body.querySelector('#btn-restore-pro-modal');
  restoreBtn?.addEventListener('click', async () => {
    setModalError('');
    restoreBtn.disabled = true;
    restoreBtn.textContent = '구매 내역 확인 중...';
    try {
      const res = await triggerRestorePurchases();
      if (res?.ok) {
        ctx.activatePro(res.planType, { purchasedAt: res.purchasedAt, expiresAt: res.expiresAt });
        closeProModal();
        showToast(res.message || '구매 내역을 복원했습니다.');
        return;
      }
      const msg = res?.message || '복원 가능한 구매 내역을 찾지 못했습니다.';
      setModalError(msg);
      showToast(msg);
    } catch (err) {
      const msg = err?.message || '구매 내역 복원 중 오류가 발생했습니다.';
      setModalError(msg);
      showToast(msg);
    } finally {
      restoreBtn.disabled = false;
      restoreBtn.textContent = '구매 내역 복원';
    }
  });
}

export function closeProModal() {
  const backdrop = document.getElementById('pro-modal');
  if (backdrop) backdrop.hidden = true;
}
