/**
 * 해부학 카드용 인체 전면/후면 미니 SVG 위치 하이라이트 도감
 * 11개 bodyZone: neck_shoulder, chest, upper_back, arm, core_front,
 *              lower_back, glute_hip, thigh_front, thigh_back, calf_shin, skeleton_motion
 */
export const BODY_ZONES = {
  neck_shoulder: { label: '목 · 어깨 상부', view: '전·후면', active: ['f_neck', 'f_shoulder', 'b_neck', 'b_shoulder'] },
  chest: { label: '가슴 · 앞쪽 갈비뼈', view: '전면 중심', active: ['f_chest'] },
  upper_back: { label: '등 상부 · 견갑골', view: '후면 중심', active: ['b_upper_back', 'b_shoulder'] },
  arm: { label: '위팔 · 아래팔', view: '전·후면', active: ['f_arm', 'b_arm'] },
  core_front: { label: '복부 · 심부 코어', view: '전면 중심', active: ['f_core', 'f_hip_front'] },
  lower_back: { label: '허리 · 요추 후면', view: '후면 중심', active: ['b_lower_back'] },
  glute_hip: { label: '엉덩이 · 고관절 외측', view: '후·측면', active: ['b_glute', 'f_hip_front'] },
  thigh_front: { label: '허벅지 앞·안쪽', view: '전면 중심', active: ['f_thigh'] },
  thigh_back: { label: '허벅지 뒤쪽', view: '후면 중심', active: ['b_thigh'] },
  calf_shin: { label: '정강이 · 종아리', view: '전·후면', active: ['f_calf', 'b_calf'] },
  skeleton_motion: { label: '관절축 · 움직임 평면', view: '전신 정렬', active: ['f_core', 'f_shoulder', 'f_thigh', 'b_upper_back', 'axis_guide'] }
};

function renderSilhouetteBase(offsetX) {
  return `
    <g transform="translate(${offsetX}, 0)">
      <circle cx="40" cy="17" r="9" class="bm-silhouette" />
      <rect x="35.5" y="25.5" width="9" height="6" rx="2" class="bm-silhouette" />
      <path d="M22 33 C22 30 58 30 58 33 L54 78 L26 78 Z" class="bm-silhouette" />
      <path d="M21 34 L13 68 L17 70 L25 42 Z" class="bm-silhouette" />
      <path d="M59 34 L67 68 L63 70 L55 42 Z" class="bm-silhouette" />
      <path d="M26 78 L38 78 L36 132 L27 132 Z" class="bm-silhouette" />
      <path d="M42 78 L54 78 L53 132 L44 132 Z" class="bm-silhouette" />
    </g>
  `;
}

function zoneCls(activeSet, key, accent = 'cobalt') {
  if (!activeSet.has(key)) return 'bm-zone-idle';
  return accent === 'coral' ? 'bm-zone-coral' : 'bm-zone-cobalt';
}

export function renderBodyMapSvg(bodyZone = 'skeleton_motion') {
  const meta = BODY_ZONES[bodyZone] || BODY_ZONES.skeleton_motion;
  const active = new Set(meta.active);

  return `
    <div class="body-map-box" role="img" aria-label="인체 위치 도해: ${meta.label} (${meta.view})">
      <div class="body-map-header">
        <span class="badge badge--brand">${meta.view}</span>
        <strong class="body-map-title">${meta.label}</strong>
      </div>
      <svg class="body-map-svg" viewBox="0 0 180 144" width="180" height="144" aria-hidden="true">
        <text x="40" y="141" text-anchor="middle" class="bm-caption">전면 (Front)</text>
        <text x="140" y="141" text-anchor="middle" class="bm-caption">후면 (Back)</text>

        ${renderSilhouetteBase(0)}
        ${renderSilhouetteBase(100)}

        <!-- 전면 하이라이트 영역 (x: 0..80) -->
        <path d="M35 25 L45 25 L47 32 L33 32 Z" class="${zoneCls(active, 'f_neck', 'coral')}" />
        <ellipse cx="23" cy="36" rx="5.5" ry="4.5" class="${zoneCls(active, 'f_shoulder', 'cobalt')}" />
        <ellipse cx="57" cy="36" rx="5.5" ry="4.5" class="${zoneCls(active, 'f_shoulder', 'cobalt')}" />
        <path d="M26 35 Q40 33 54 35 L52 49 Q40 51 28 49 Z" class="${zoneCls(active, 'f_chest', 'cobalt')}" />
        <rect x="30" y="51" width="20" height="22" rx="4" class="${zoneCls(active, 'f_core', 'cobalt')}" />
        <path d="M27 72 L38 72 L36 79 L27 78 Z" class="${zoneCls(active, 'f_hip_front', 'coral')}" />
        <path d="M42 72 L53 72 L53 78 L44 79 Z" class="${zoneCls(active, 'f_hip_front', 'coral')}" />
        <path d="M20 40 L14 66 L18 67 L24 44 Z" class="${zoneCls(active, 'f_arm', 'cobalt')}" />
        <path d="M60 40 L66 66 L62 67 L56 44 Z" class="${zoneCls(active, 'f_arm', 'cobalt')}" />
        <path d="M27 80 L38 80 L36 105 L27 105 Z" class="${zoneCls(active, 'f_thigh', 'cobalt')}" />
        <path d="M42 80 L53 80 L53 105 L44 105 Z" class="${zoneCls(active, 'f_thigh', 'cobalt')}" />
        <path d="M27 108 L36 108 L35 129 L28 129 Z" class="${zoneCls(active, 'f_calf', 'coral')}" />
        <path d="M44 108 L53 108 L52 129 L45 129 Z" class="${zoneCls(active, 'f_calf', 'coral')}" />

        <!-- 후면 하이라이트 영역 (x: 100..180) -->
        <path d="M135 25 L145 25 L147 33 L133 33 Z" class="${zoneCls(active, 'b_neck', 'coral')}" />
        <ellipse cx="123" cy="36" rx="5.5" ry="4.5" class="${zoneCls(active, 'b_shoulder', 'coral')}" />
        <ellipse cx="157" cy="36" rx="5.5" ry="4.5" class="${zoneCls(active, 'b_shoulder', 'coral')}" />
        <path d="M126 34 L154 34 L151 56 L129 56 Z" class="${zoneCls(active, 'b_upper_back', 'cobalt')}" />
        <rect x="131" y="57" width="18" height="15" rx="3" class="${zoneCls(active, 'b_lower_back', 'coral')}" />
        <path d="M127 72 L153 72 L153 85 L141 85 L140 79 L139 85 L127 85 Z" class="${zoneCls(active, 'b_glute', 'cobalt')}" />
        <path d="M120 40 L114 66 L118 67 L124 44 Z" class="${zoneCls(active, 'b_arm', 'coral')}" />
        <path d="M160 40 L166 66 L162 67 L156 44 Z" class="${zoneCls(active, 'b_arm', 'coral')}" />
        <path d="M127 86 L138 86 L136 106 L127 106 Z" class="${zoneCls(active, 'b_thigh', 'cobalt')}" />
        <path d="M142 86 L153 86 L153 106 L144 106 Z" class="${zoneCls(active, 'b_thigh', 'cobalt')}" />
        <path d="M127 109 L136 109 L135 129 L128 129 Z" class="${zoneCls(active, 'b_calf', 'cobalt')}" />
        <path d="M144 109 L153 109 L152 129 L145 129 Z" class="${zoneCls(active, 'b_calf', 'cobalt')}" />

        ${active.has('axis_guide') ? `
          <line x1="40" y1="8" x2="40" y2="132" stroke="#E11D48" stroke-width="1.2" stroke-dasharray="3 2" />
          <line x1="15" y1="74" x2="65" y2="74" stroke="#1D4ED8" stroke-width="1.2" stroke-dasharray="3 2" />
        ` : ''}
      </svg>
    </div>
  `;
}
