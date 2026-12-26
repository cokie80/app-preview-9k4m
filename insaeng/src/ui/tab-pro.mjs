import {
  MONETIZATION_CONFIG,
  hasUnlockedProContent,
  isPaidProMember
} from '../services/monetization.mjs';
import { getTodayKey } from '../services/storage.mjs';
import { escapeHtml } from './dom.mjs';

export function renderProTab(state) {
  const isPro = isPaidProMember(state);
  const unlockedToday = hasUnlockedProContent(state, getTodayKey());
  const lifetime = MONETIZATION_CONFIG.plans.lifetime;
  const monthly = MONETIZATION_CONFIG.plans.monthly;

  return `
    <section aria-labelledby="pro-heading">
      <div class="section-head">
        <h2 id="pro-heading" class="section-title">인생구도 PRO 패스 & 촬영 환경 설정</h2>
        <p class="section-desc">매달 빠져나가는 구독료 부담 없이, 커피 한 잔 값(4,900원) 평생 소장 패스로 모든 포즈·필름·내 사진 윤곽선 20슬롯을 영구 소장하세요.</p>
      </div>

      <div class="card" style="border-color: rgba(52, 211, 153, 0.45); background: linear-gradient(160deg, rgba(16, 185, 129, 0.14), rgba(17, 24, 39, 0.96));">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
          <span class="brand-badge">${isPro ? 'PRO 정식 활성화 완료' : unlockedToday ? '오늘 자정까지 무료 해금 중' : escapeHtml(lifetime.badge)}</span>
          <span style="font-size:0.78rem; color:var(--text-secondary);">스토어 공식 인앱결제</span>
        </div>

        <h3 style="margin:0 0 6px; font-size:1.15rem; font-weight:900;">${escapeHtml(lifetime.title)} · ${escapeHtml(lifetime.priceLabel)}</h3>
        <p style="margin:0 0 12px; font-size:0.83rem; color:var(--text-secondary);">${escapeHtml(lifetime.desc)}</p>

        ${
          isPro
            ? `
          <div class="tip-box" style="border-color:var(--accent-mint-bright);">
            <strong>현재 이용 중인 플랜:</strong> ${state.monetization.planType === 'monthly' ? '월간 정기구독 PRO' : '평생 소장 패스 PRO'}<br />
            모든 24종 프로 광학 구도, 20종 아이폰 기종·필름 필터, 동영상 필터 녹화, 내 사진 윤곽선 20슬롯 및 광고 제거가 영구 적용되어 있습니다.
          </div>
        `
            : `
          <div style="display:grid; grid-template-columns:1fr; gap:10px; margin-bottom:12px;">
            <button type="button" class="btn-primary" data-action="purchase-pro" data-plan="lifetime">
              4,900원 평생 소장 패스 시작하기 (추가 구독료 0원)
            </button>
            <button type="button" class="btn-secondary" data-action="purchase-pro" data-plan="monthly">
              여행 기간만 가볍게 · ${escapeHtml(monthly.priceLabel)} 정기구독
            </button>
            <button type="button" class="btn-amber" data-action="watch-reward-ad">
              짧은 광고 1편 보고 오늘 하루 PRO 전체 무료 열기
            </button>
          </div>
        `
        }

        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; padding-top:10px; border-top:1px solid var(--border-subtle); font-size:0.74rem; color:var(--text-muted);">
          <button type="button" class="btn-secondary" style="padding:7px 12px; font-size:0.76rem;" data-action="restore-purchases">기존 구매 내역 복원</button>
          <span>기기 변경 후에도 동일 스토어 계정으로 즉시 복원됩니다.</span>
        </div>
        <p style="margin:10px 0 0; font-size:0.72rem; color:var(--text-muted); line-height:1.45;">
          • ${escapeHtml(lifetime.legalNotice)}<br />
          • ${escapeHtml(monthly.legalNotice)}
        </p>
      </div>

      <div class="card">
        <strong style="display:block; font-size:0.92rem; margin-bottom:10px;">촬영 편의 & 데이터 백업 설정</strong>

        <div class="control-row">
          <span class="control-label">찍어주는 분용 상단 큰 코칭 배너 표시</span>
          <button type="button" class="vf-chip ${state.settings.askModeBanner ? 'is-active' : ''}" data-action="toggle-setting" data-key="askModeBanner">
            ${state.settings.askModeBanner ? '켜짐' : '꺼짐'}
          </button>
        </div>

        <div class="control-row">
          <span class="control-label">초록불 1.2초 유지 시 자동 셔터 촬영</span>
          <button type="button" class="vf-chip ${state.settings.autoShutter ? 'is-active' : ''}" data-action="toggle-setting" data-key="autoShutter">
            ${state.settings.autoShutter ? '켜짐' : '꺼짐'}
          </button>
        </div>

        <div class="control-row">
          <span class="control-label">무음 셔터 모드 (카페·실내 에티켓)</span>
          <button type="button" class="vf-chip ${state.settings.silentShutter ? 'is-active' : ''}" data-action="toggle-setting" data-key="silentShutter">
            ${state.settings.silentShutter ? '무음 켜짐' : '효과음 켜짐'}
          </button>
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:14px;">
          <button type="button" class="btn-secondary" data-action="export-backup">내 즐겨찾기·윤곽선 백업 저장</button>
          <label for="backup-import-input" class="btn-secondary" style="cursor:pointer;">백업 파일 불러오기</label>
          <input id="backup-import-input" type="file" accept="application/json,.json" hidden />
          <button type="button" class="btn-secondary" style="color:#FDA4AF; border-color:rgba(244,63,94,0.35);" data-action="reset-all-data">
            앱 설정·커스텀 윤곽선 전체 초기화
          </button>
        </div>
      </div>
    </section>
  `;
}
