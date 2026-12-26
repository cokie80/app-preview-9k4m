const LEGAL_DOCS = {
  privacy: {
    title: '개인정보 처리방침',
    updatedAt: '시행일: 2026년 12월 24일',
    html: `
      <h3>1. 개인정보 및 학습 데이터의 기기 내 처리 원칙</h3>
      <p>구술패스(이하 "앱")는 별도의 회원가입 없이 이용할 수 있으며, 모의면접 채점 기록·해부학 암기 현황·약점 북마크 등 모든 학습 데이터는 이용자 기기 내부 저장소(localStorage)에만 저장되고 외부 서버로 전송되지 않습니다.</p>

      <h3>2. 마이크 접근 권한 및 음성 녹음 처리</h3>
      <p>실전 구술 모의면접에서 이용자가 [내 답변 녹음] 기능을 실행할 때에만 마이크 권한(iOS NSMicrophoneUsageDescription / Android RECORD_AUDIO)을 사용합니다.</p>
      <ul>
        <li>녹음된 음성은 기기 메모리 내에서 본인이 즉시 다시 들어보는 용도로만 일시 처리됩니다.</li>
        <li>녹음 파일은 개발사 또는 제3자 서버로 절대 전송·수집·보관되지 않으며, 문항 이동·화면 이탈·앱 종료 시 즉시 메모리에서 해제·파기됩니다.</li>
      </ul>

      <h3>3. 광고 식별자 및 제3자 SDK 처리 안내</h3>
      <p>무료 플랜의 배너 및 보상형 광고 제공을 위해 Google AdMob SDK가 모바일 앱 환경에서 아래 정보를 처리할 수 있습니다.</p>
      <ul>
        <li><strong>Google AdMob:</strong> 기기 광고 식별자(iOS IDFA, Android AAID), 기기·네트워크 기본 정보, 광고 노출·상호작용 정보 (UMP 동의 및 iOS ATT 추적 허용 여부에 따라 처리되며, 기기 설정에서 언제든 광고 추적을 제한할 수 있습니다).</li>
        <li><strong>인앱 결제(Apple App Store · Google Play · RevenueCat):</strong> 이용권 구매 및 구매 복원 검증을 위해 스토어가 발급한 익명 영수증·구독 상태만 확인하며, 카드번호 등 민감 결제 정보는 앱이 수집하지 않습니다.</li>
      </ul>

      <h3>4. 이용자의 권리 및 데이터 파기 방법</h3>
      <p>이용자는 앱 내 [통계·PRO &gt; 전체 기록 초기화]를 통해 학습 기록을 즉시 삭제하거나, 앱을 삭제하여 기기 내 모든 데이터를 영구 파기할 수 있습니다.</p>

      <h3>5. 개인정보 보호 문의</h3>
      <p>앱 이용 및 개인정보 관련 문의: support@gusulpass.kr</p>
    `
  },
  terms: {
    title: '이용약관',
    updatedAt: '시행일: 2026년 12월 24일',
    html: `
      <h3>1. 서비스 목적 및 비공식 독립 학습 도구 고지</h3>
      <p>본 앱은 국민체육진흥공단 및 민간 자격 협회와 무관한 독립 수험 학습 도구이며, 수록 문항과 모범답변은 공개 출제 범위를 바탕으로 자체 제작한 학습 자료입니다. 공식 시험 요강 및 공고는 반드시 체육지도자 연수원(sqms.kspo.or.kr)에서 확인하시기 바랍니다.</p>

      <h3>2. 유료 이용권 과금 · 자동갱신 · 해지 조건</h3>
      <ul>
        <li><strong>구술패스 PRO 월간 구독 (월 4,900원 · 자동갱신 정기권):</strong> 구매 확인 시 이용자의 App Store 또는 Google Play 계정으로 요금이 청구됩니다. 현재 구독 기간 종료 최소 24시간 전에 자동갱신을 해지하지 않으면 매월 동일 금액(4,900원)이 자동 청구됩니다. 구독 관리 및 해지는 기기의 스토어 계정 구독 설정에서 언제든 직접 진행할 수 있습니다.</li>
        <li><strong>시험 시즌 합격패스 (7,900원 · 비갱신 90일 이용권):</strong> 1회 결제로 구매일로부터 90일 동안 PRO 전체 기능을 이용하는 기간제 상품입니다. 자동 갱신(추가 자동 결제)되지 않으며, 90일 이용 기간 만료 시 자동으로 무료 플랜으로 전환됩니다.</li>
      </ul>

      <h3>3. 구매 내역 복원 및 환불</h3>
      <p>기기 변경 또는 앱 재설치 시 동일 스토어 계정으로 로그인한 상태에서 [구매 내역 복원] 버튼을 통해 유효한 이용권을 복원할 수 있습니다. 인앱 결제의 청약철회 및 환불은 결제한 각 앱 스토어(Apple App Store / Google Play)의 환불 정책에 따릅니다.</p>

      <h3>4. 면책 및 건강·안전 유의사항</h3>
      <p>앱 내 운동 지도법·해부학·응급처치 요약은 수험 대비 학습 참고용이며, 실제 의료 진단이나 치료를 대체하지 않습니다.</p>
    `
  }
};

export function openLegalModal(docType = 'privacy') {
  const backdrop = document.getElementById('legal-modal');
  const body = document.getElementById('legal-modal-body');
  if (!backdrop || !body) return;

  const activeKey = docType === 'terms' ? 'terms' : 'privacy';
  const doc = LEGAL_DOCS[activeKey];

  body.innerHTML = `
    <div class="section-head">
      <div>
        <h2 id="legal-modal-title" class="section-title">${doc.title}</h2>
        <p class="section-desc">${doc.updatedAt}</p>
      </div>
      <button type="button" class="btn btn--sm" data-legal-close aria-label="약관 창 닫기">닫기</button>
    </div>

    <div class="chip-row" style="margin-bottom:12px;" role="tablist" aria-label="약관 문서 전환">
      <button type="button" class="chip" data-legal-tab="privacy" aria-pressed="${activeKey === 'privacy'}">개인정보 처리방침</button>
      <button type="button" class="chip" data-legal-tab="terms" aria-pressed="${activeKey === 'terms'}">이용약관</button>
    </div>

    <div class="question-box legal-body" style="background:var(--bg-surface);">
      ${doc.html}
    </div>
  `;

  backdrop.hidden = false;

  body.querySelector('[data-legal-close]')?.addEventListener('click', closeLegalModal);
  body.querySelectorAll('[data-legal-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openLegalModal(btn.getAttribute('data-legal-tab'));
    });
  });
}

export function closeLegalModal() {
  const backdrop = document.getElementById('legal-modal');
  if (backdrop) backdrop.hidden = true;
}
