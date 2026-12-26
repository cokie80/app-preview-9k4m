import { openModal } from './dom.mjs';

export function showGuideModal() {
  openModal({
    title: '30초 만에 끝내는 인생샷 3대 공식',
    bodyHtml: `
      <div style="display:flex; flex-direction:column; gap:12px;">
        <div class="tip-box">
          <span class="tip-role photographer">공식 1 · 전신 다리 길이는 '발끝 여백 0%'가 결정합니다</span>
          <p style="margin:4px 0 0;">폰을 눈높이에서 들고 찍으면 머리가 크고 다리가 짧게 나옵니다. <strong>배꼽~허리 높이</strong>로 폰을 낮추고, 신발 밑창을 화면 맨 아래 점선에 딱 붙이고 머리 위 하늘 여백을 넓게 남기세요.</p>
        </div>
        <div class="tip-box">
          <span class="tip-role model">공식 2 · 남에게 부탁할 땐 '초록불 자동촬영'을 켜세요</span>
          <p style="margin:4px 0 0;">연인이나 행인에게 부탁할 때 길게 설명할 필요 없이 <strong>"테두리에 초록불 들어오면 찍어주세요!"</strong> 한마디면 수평과 비율이 완벽하게 맞습니다.</p>
        </div>
        <div class="tip-box">
          <span class="tip-role photographer">공식 3 · 카페·음식 사진은 1.3x~2.0x 줌이 핵심입니다</span>
          <p style="margin:4px 0 0;">가까이 다가서서 1.0x 광각으로 찍으면 얼굴과 접시가 볼록하게 왜곡되고 폰 그림자가 집니다. 반 걸음 물러나 <strong>1.3x 또는 2x 버튼</strong>을 누르면 화보처럼 깔끔하게 담깁니다.</p>
        </div>
      </div>
    `
  });
}
