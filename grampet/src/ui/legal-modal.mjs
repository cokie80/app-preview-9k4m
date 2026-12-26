import { t } from '../i18n/messages.mjs';
import { esc } from './dom.mjs';

export const SUPPORT_EMAIL = 'support@grampet.app';

export const LEGAL_DOCS = Object.freeze({
  ko: {
    effectiveDate: '시행일: 2026년 12월 24일 · 최종 개정: 2026년 12월 24일',
    privacyTitle: '개인정보 처리방침',
    privacySections: [
      ['1. 기기 내부 저장 원칙', '그램펫(GramPet)에 입력하는 반려동물 이름, 체중, 사료 열량, 간식 및 급여 기록은 사용자의 기기 내부 저장소(LocalStorage)에만 저장되며 개발자 외부 서버로 전송·수집되지 않습니다.'],
      ['2. 광고 식별자 및 동의 (Google AdMob)', '모바일 앱 무료 버전에서는 배너 및 보상형 광고 제공을 위해 Google AdMob SDK가 사용될 수 있습니다. 이 과정에서 기기·광고 식별자(iOS IDFA, Android AAID) 및 기본 광고 성과 데이터가 Google 개인정보 보호정책에 따라 처리될 수 있으며, iOS 앱 추적 투명성(ATT) 및 Google UMP 동의 절차를 준수합니다.'],
      ['3. 인앱 구독 결제 확인 (RevenueCat)', 'GramPet PRO 구독 상태 확인을 위해 Apple App Store 및 Google Play의 익명 영수증 토큰이 RevenueCat을 통해 검증되며, 신용카드 번호 등 민감 결제 정보는 앱에 저장되지 않습니다.'],
      ['4. 데이터 백업 및 삭제 권리', '사용자는 언제든지 [체중·PRO] 탭에서 JSON 백업 파일을 직접 내보내거나 [전체 초기화] 및 앱 삭제를 통해 기기 내 모든 기록을 즉시 영구 삭제할 수 있습니다.'],
      ['5. 개인정보 보호 문의처', `개인정보 처리 및 권리 행사 관련 문의는 공식 이메일(${SUPPORT_EMAIL})로 연락해 주시기 바랍니다.`]
    ],
    termsTitle: '이용약관',
    termsSections: [
      ['1. 서비스 목적 및 수의학 면책 고지', '본 앱의 사료량·간식 차감·BCS 체형 점검·산패 계산 결과는 공개된 수의영양학 학술 공식(RER/MER 등)을 참고한 일반 정보 제공 목적이며, WSAVA 등 기관과 공식 제휴·인증 관계가 아닙니다. 본 앱은 수의사의 진료·처방을 대체할 수 없으며, 성장기·노령·임신·기저질환 반려동물은 반드시 수의사와 상담해야 합니다.'],
      ['2. GramPet PRO 자동 갱신 구독 안내', '구독 상품명: GramPet PRO (월간 구독). 구매 확인 시 사용자의 App Store 또는 Google Play 계정에 요금이 청구됩니다. 현재 구독 기간이 종료되기 최소 24시간 전에 자동 갱신을 해지하지 않으면 매월 동일한 금액으로 자동 갱신되며, 기간 종료 전 24시간 이내에 갱신 요금이 청구됩니다.'],
      ['3. 구독 관리·해지 및 복원', '구독 해지는 앱 삭제만으로 처리되지 않으며, 기기의 App Store 계정 설정 또는 Google Play [정기 결제 / 구독 관리] 메뉴에서 언제든 직접 해지할 수 있습니다. 기기 변경 시 [구매 내역 복원] 버튼으로 기존 구독 권한을 복원할 수 있습니다.'],
      ['4. 고객 지원 문의', `서비스 이용 문의: ${SUPPORT_EMAIL}`]
    ]
  },
  en: {
    effectiveDate: 'Effective Date: December 24, 2026 · Last Updated: December 24, 2026',
    privacyTitle: 'Privacy Policy',
    privacySections: [
      ['1. Local-Only Data Storage', 'Pet names, weights, food calorie settings, daily treat logs, and weight records entered in GramPet are stored locally on your device (LocalStorage) and are never transmitted to developer servers.'],
      ['2. Advertising Identifiers & Consent (Google AdMob)', 'In the free mobile app tier, Google AdMob may process device/advertising identifiers (iOS IDFA, Android AAID) and diagnostic ad data to serve banner and rewarded ads, strictly following Apple App Tracking Transparency (ATT) and Google UMP user consent flows.'],
      ['3. In-App Subscriptions (RevenueCat)', 'GramPet PRO subscription entitlements are verified via anonymous purchase receipts through Apple App Store, Google Play, and RevenueCat. We never collect or store your credit card or billing details.'],
      ['4. Data Export & Deletion', 'You may export your records as a JSON backup or permanently delete all local pet data anytime using [Reset All Data] in the Weight·PRO tab or by uninstalling the app.'],
      ['5. Privacy Contact', `For privacy inquiries or data rights requests, please contact us at ${SUPPORT_EMAIL}.`]
    ],
    termsTitle: 'Terms of Use',
    termsSections: [
      ['1. Educational Reference & Veterinary Disclaimer', 'All feeding amounts, treat deductions, BCS body checks, and freshness estimates are general references based on published veterinary nutrition equations (RER/MER). GramPet is not affiliated with or endorsed by WSAVA and does not replace veterinary medical advice. Always consult a licensed veterinarian.'],
      ['2. Auto-Renewing Subscription Terms', 'Subscription: GramPet PRO (Monthly). Payment is charged to your Apple ID or Google Play account at confirmation of purchase. Subscription automatically renews monthly unless auto-renew is turned off at least 24 hours before the end of the current period. Your account will be charged for renewal within 24 hours prior to the end of the current period.'],
      ['3. Managing, Canceling & Restoring Purchases', 'Uninstalling the app does not cancel an active subscription. You can manage or cancel anytime in your App Store or Google Play Account Subscription Settings, and restore active entitlements on new devices via [Restore Purchases].'],
      ['4. Support Contact', `Customer support: ${SUPPORT_EMAIL}`]
    ]
  },
  ja: {
    effectiveDate: '施行日：2026年12月24日 ・ 最終改定日：2026年12月24日',
    privacyTitle: 'プライバシーポリシー',
    privacySections: [
      ['1. 端末内保存の原則', 'GramPetに入力されたペットの名前・体重・フード熱量・おやつ履歴・体重記録はお使いの端末内（LocalStorage）にのみ保存され、開発者の外部サーバーへ送信・収集されることはありません。'],
      ['2. 広告識別子と同意管理（Google AdMob）', '無料プランではバナー広告およびリワード広告配信のためGoogle AdMob SDKを利用する場合があります。iOSのATT（トラッキング許可）およびGoogle UMPの同意手順に基づき、端末・広告識別子（IDFA/AAID）等がGoogleのポリシーに従って処理される場合があります。'],
      ['3. 定期購入の確認（RevenueCat）', 'GramPet PROの有効確認にはApp StoreおよびGoogle Playの匿名レシートトークンがRevenueCat経由で検証され、クレジットカード番号等の決済情報はアプリ内に保存されません。'],
      ['4. データの書き出しと削除', '「体重・PRO」タブからいつでもJSONバックアップを書き出すことができ、「すべて初期化」またはアプリのアンインストールにより端末内の全データを即座に削除できます。'],
      ['5. お問い合わせ窓口', `個人情報およびプライバシーに関するお問い合わせ窓口：${SUPPORT_EMAIL}`]
    ],
    termsTitle: '利用規約',
    termsSections: [
      ['1. サービス目的および獣医学的免責事項', '本アプリの給与量・おやつ控除・BCS体型チェック・酸化計算は公開されている獣医栄養学式（RER/MER等）を参考にした一般的な目安であり、WSAVA等の団体とは公式提携・認定関係にありません。獣医師の診察や指導に代わるものではなく、成長期・シニア・持病のあるペットは必ず獣医師にご相談ください。'],
      ['2. GramPet PRO 自動更新サブスクリプション', '商品名：GramPet PRO（月額定期購入）。購入確認時にApp StoreまたはGoogle Playアカウントに課金されます。現在の購読期間終了の24時間前までに自動更新をオフにしない限り毎月自動更新され、期間終了前の24時間以内に更新料金が請求されます。'],
      ['3. 解約方法および購入の復元', 'アプリを削除しても定期購入は自動解約されません。端末のApp StoreまたはGoogle Playアカウントの「サブスクリプション（定期購入）」設定からいつでも解約でき、機種変更時は「購入を復元」ボタンから権限を復元できます。'],
      ['4. サポート連絡先', `お問い合わせ：${SUPPORT_EMAIL}`]
    ]
  }
});

export function openLegalDocumentModal(rootEl, closeFn, { lang = 'ko', docType = 'privacy' }) {
  const bundle = LEGAL_DOCS[lang] || LEGAL_DOCS.ko;
  const isTerms = docType === 'terms';
  const title = isTerms ? bundle.termsTitle : bundle.privacyTitle;
  const sections = isTerms ? bundle.termsSections : bundle.privacySections;

  rootEl.innerHTML = `
    <div class="modal-panel modal-panel-lg" role="dialog" aria-modal="true" aria-labelledby="legal-modal-title">
      <div class="card-title" style="margin-bottom:4px">
        <div>
          <h2 id="legal-modal-title" style="margin:0;font-size:1.05rem">${esc(title)}</h2>
          <p style="margin:4px 0 0;font-size:0.78rem;color:#64748b">${esc(bundle.effectiveDate)}</p>
        </div>
        <button type="button" class="btn btn-sm" data-modal-close>${esc(t(lang, 'modal_close'))}</button>
      </div>
      <div class="legal-body">
        ${sections.map(([heading, body]) => `
          <div>
            <h3>${esc(heading)}</h3>
            <p>${esc(body)}</p>
          </div>
        `).join('')}
      </div>
      <div class="input-row" style="justify-content:flex-end">
        <button type="button" class="btn btn-primary" data-modal-close>${esc(t(lang, 'modal_close'))}</button>
      </div>
    </div>
  `;
  rootEl.hidden = false;
  rootEl.querySelector('[data-modal-close]')?.focus();
  return closeFn;
}
