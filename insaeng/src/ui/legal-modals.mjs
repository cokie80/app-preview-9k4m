import { openModal } from './dom.mjs';

export const SUPPORT_EMAIL = 'privacy@insaenggudo.kr';

export function showPrivacyPolicyModal() {
  openModal({
    title: '인생구도 개인정보 처리방침 (시행일: 2026-12-26)',
    bodyHtml: `
      <h3 style="margin:0 0 6px; color:var(--accent-mint-bright); font-size:0.92rem;">1. 카메라·사진 데이터의 100% 기기 내 처리 원칙</h3>
      <p style="margin:0 0 12px;">인생구도는 회원가입 없이 이용 가능하며, 실시간 카메라 화면, 촬영 사진, 내 사진 윤곽선 변환 이미지는 외부 서버로 전송·수집되지 않고 오직 이용자 기기 내부에서만 처리됩니다.</p>

      <h3 style="margin:0 0 6px; color:var(--accent-mint-bright); font-size:0.92rem;">2. 광고 식별자 및 결제 처리</h3>
      <p style="margin:0 0 12px;">무료 플랜 운영을 위해 Google AdMob SDK가 이용자 동의(UMP / iOS ATT)에 따라 광고 식별자(IDFA/AAID)를 처리할 수 있으며, 유료 PRO 회원에게는 광고 및 추적 창이 표시되지 않습니다. 결제는 App Store · Google Play 및 RevenueCat을 통해 안전하게 검증됩니다.</p>

      <h3 style="margin:0 0 6px; color:var(--accent-mint-bright); font-size:0.92rem;">3. 삭제 권리 및 문의처</h3>
      <p style="margin:0;">앱 내 [PRO·설정] 탭의 [전체 초기화] 또는 앱 삭제로 모든 로컬 데이터를 즉시 파기할 수 있습니다.<br />개인정보 보호 문의: <strong>${SUPPORT_EMAIL}</strong></p>
    `
  });
}

export function showTermsModal() {
  openModal({
    title: '인생구도 서비스 이용약관',
    bodyHtml: `
      <ul style="margin:0; padding-left:18px; display:flex; flex-direction:column; gap:8px;">
        <li><strong>PRO 평생 소장 패스 (4,900원 · 1회 결제):</strong> 비갱신 평생 이용권으로 추가 월 청구 없이 모든 PRO 포즈, 필름 필터, 커스텀 윤곽선 및 광고 제거 혜택을 이용합니다.</li>
        <li><strong>월간 정기구독 (월 1,900원 · 자동 갱신):</strong> 구독 기간 종료 최소 24시간 전에 스토어 구독 설정에서 해지하지 않으면 매월 동일 금액이 자동 청구됩니다.</li>
        <li><strong>촬영 안전 주의:</strong> 야외·도로변·계단·해안가 등에서 가이드를 보며 촬영할 때는 반드시 주변 안전을 먼저 확인해 주시기 바랍니다.</li>
      </ul>
    `
  });
}
