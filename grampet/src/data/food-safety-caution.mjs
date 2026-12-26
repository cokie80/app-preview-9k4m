export const FOOD_SAFETY_CAUTION = Object.freeze([
  {
    id: 'apple',
    level: 'caution',
    kcalPer10g: 5,
    names: { ko: '사과 (씨·심 제거)', en: 'Apple (Seedless)', ja: 'りんご（種・芯除去）' },
    reasons: {
      ko: '식이섬유와 비타민이 풍부하지만 씨앗에 미량의 시안화물(아미그달린)이 있습니다.',
      en: 'Rich in fiber and vitamins, but seeds and core contain trace cyanide compounds.',
      ja: '食物繊維が豊富ですが、種や芯に微量のシアン化合物が含まれます。'
    },
    notes: {
      ko: '씨앗·심·질긴 껍질을 완전히 제거하고 과육만 작게 잘라 급여하세요.',
      en: 'Remove all seeds, stem, and core before serving small bite-sized slices.',
      ja: '種・芯・硬い皮を完全に取り除き、果肉のみを小さく切って与えてください。'
    }
  },
  {
    id: 'banana',
    level: 'caution',
    kcalPer10g: 9,
    names: { ko: '바나나', en: 'Banana', ja: 'バナナ' },
    reasons: {
      ko: '당분과 칼륨 함량이 높아 과다 급여 시 비만·변비 또는 신장질환 악화를 부를 수 있습니다.',
      en: 'High in natural sugar and potassium; excess amounts risk weight gain or constipation.',
      ja: '糖分とカリウムが高めのため、与えすぎは肥満や便秘の原因になります。'
    },
    notes: {
      ko: '껍질을 벗겨 1~2조각 소량만 급여하고 신장·당뇨 질환 시 수의사와 상의하세요.',
      en: 'Serve only 1-2 thin slices without peel; avoid for diabetic or kidney patients.',
      ja: '皮をむいて1〜2切れの少量にし、腎臓・糖尿病の子は控えましょう。'
    }
  },
  {
    id: 'watermelon',
    level: 'caution',
    kcalPer10g: 3,
    names: { ko: '수박 (씨·껍질 제거)', en: 'Watermelon (Seedless Flesh)', ja: 'スイカ（種・皮除去）' },
    reasons: {
      ko: '수분 보충에 좋으나 씨앗은 장폐색, 껍질은 소화불량·설사를 유발할 수 있습니다.',
      en: 'Hydrating low-calorie treat, but seeds cause obstruction and rind upsets digestion.',
      ja: '水分補給に良いですが、種は腸閉塞、皮は消化不良の原因になります。'
    },
    notes: {
      ko: '흰 껍질 부분과 검은 씨를 모두 제거한 붉은 과육만 급여하세요.',
      en: 'Feed only seed-free red flesh with all green/white rind removed.',
      ja: '白い皮と種をすべて取り除いた赤い果肉だけを与えてください。'
    }
  },
  {
    id: 'strawberry',
    level: 'caution',
    kcalPer10g: 3.5,
    names: { ko: '딸기 (꼭지 제거)', en: 'Strawberry (Stem Removed)', ja: 'いちご（ヘタ除去）' },
    reasons: {
      ko: '항산화 비타민C가 풍부하지만 당분이 있어 소량만 급여하는 것이 좋습니다.',
      en: 'Antioxidant-rich, though natural sugars require portion control.',
      ja: 'ビタミンCが豊富ですが糖分を含むため少量にとどめましょう。'
    },
    notes: {
      ko: '초록 꼭지를 떼고 깨끗이 씻은 뒤 작게 잘라 1~2알 이내로 주세요.',
      en: 'Wash thoroughly, remove leafy tops, and dice into small pieces.',
      ja: '緑のヘタを取りよく洗ってから、小さく切って1〜2粒までにしてください。'
    }
  },
  {
    id: 'plain_yogurt',
    level: 'caution',
    kcalPer10g: 6,
    names: { ko: '무염·무가당 플레인 요거트', en: 'Plain Unsweetened Yogurt', ja: '無塩・無糖プレーンヨーグルト' },
    reasons: {
      ko: '유산균이 들어있지만 유당불내증이 있는 반려동물에게는 설사·가스를 유발할 수 있습니다.',
      en: 'Offers probiotics, yet lactose intolerance can trigger soft stools or gas.',
      ja: '乳酸菌が摂れますが、乳糖不耐症の子は下痢やお腹の張りが出ることがあります。'
    },
    notes: {
      ko: '자일리톨·설탕·과일 시럽이 없는 순수 플레인 제품만 티스푼 소량 테스트하세요.',
      en: 'Verify zero xylitol or added sugar; test a tiny teaspoon first.',
      ja: 'キシリトール・砂糖不使用を確認し、まず小さじ1杯未満から試してください。'
    }
  },
  {
    id: 'boiled_egg',
    level: 'caution',
    kcalPer10g: 15,
    names: { ko: '완숙 계란', en: 'Hard-Boiled Egg', ja: '固ゆで卵' },
    reasons: {
      ko: '양질의 단백질이지만 날계란 흰자의 아비딘은 비오틴 결핍을, 고열량은 비만을 유발합니다.',
      en: 'Great protein source, but raw egg whites contain avidin (biotin blocker) and calories add up.',
      ja: '良質なタンパク質ですが、生卵白のアビジンはビオチン欠乏を招きます。'
    },
    notes: {
      ko: '소금 간 없이 노른자와 흰자 모두 완숙으로 익혀 식힌 뒤 소량만 급여하세요.',
      en: 'Serve fully cooked, unseasoned, and cooled in small portions.',
      ja: '塩なしで白身・黄身ともにしっかり固ゆでにし、冷まして少量与えてください。'
    }
  },
  {
    id: 'steamed_sweet_potato',
    level: 'caution',
    kcalPer10g: 13,
    names: { ko: '찐 고구마', en: 'Steamed Sweet Potato', ja: '蒸しサツマイモ' },
    reasons: {
      ko: '기호성과 식이섬유가 좋지만 탄수화물·칼로리가 높아 비만·당뇨견은 주의해야 합니다.',
      en: 'Palatable and high-fiber, yet calorie- and carb-dense for overweight or diabetic pets.',
      ja: '嗜好性と食物繊維が高い一方、糖質とカロリーが高めです。'
    },
    notes: {
      ko: '껍질을 벗기고 목이 메지 않게 으깨거나 아주 작게 잘라 소량 급여하세요.',
      en: 'Peel skin and mash or cube finely to prevent choking.',
      ja: '皮をむき、喉に詰まらないよう潰すか小さく切って少量与えてください。'
    }
  },
  {
    id: 'peanut_butter',
    level: 'caution',
    kcalPer10g: 59,
    names: { ko: '무염 100% 땅콩버터', en: 'Unsalted Peanut Butter (No Xylitol)', ja: '無塩ピーナッツバター（キシリトール無添加）' },
    reasons: {
      ko: '열량과 지방이 매우 높으며, 시중 제품에 맹독성 자일리톨이 섞인 경우가 있습니다.',
      en: 'Very high in fat/calories, and some commercial brands contain lethal xylitol.',
      ja: '非常に高カロリー・高脂質で、市販品には猛毒のキシリトール入りがあります。'
    },
    notes: {
      ko: '원재료 100% 땅콩(무염·무당·자일리톨 무첨가)만 확인 후 콩알 크기만 급여하세요.',
      en: 'Confirm 100% peanuts only (no xylitol/salt/sugar) and limit to a pea-sized dab.',
      ja: '原材料ピーナッツ100%（無塩・無糖・キシリトール無添加）を必ず確認し極少量に。'
    }
  },
  {
    id: 'cooked_shrimp',
    level: 'caution',
    kcalPer10g: 10,
    names: { ko: '무염 익힌 새우', en: 'Plain Cooked Shrimp', ja: '無塩の加熱エビ' },
    reasons: {
      ko: '저지방 고단백이지만 갑각류 알레르기와 콜레스테롤, 껍질·꼬리 찔림 위험이 있습니다.',
      en: 'Lean protein, yet shellfish allergies and sharp shells/tails pose risks.',
      ja: '低脂質・高タンパクですが、甲殻類アレルギーや殻・尻尾の刺傷に注意が必要です。'
    },
    notes: {
      ko: '머리·껍질·꼬리·내장을 완전히 제거하고 간 없이 삶아 소량만 급여하세요.',
      en: 'Devein and remove head, shell, and tail completely before boiling plain.',
      ja: '頭・殻・尻尾・背ワタを完全に取り、味付けなしで茹でて少量与えてください。'
    }
  },
  {
    id: 'ripe_tomato',
    level: 'caution',
    kcalPer10g: 2,
    names: { ko: '완숙 빨간 토마토', en: 'Ripe Red Tomato (Flesh Only)', ja: '完熟トマト（ヘタ・茎除去）' },
    reasons: {
      ko: '잘 익은 과육은 안전하지만 초록 꼭지·줄기·덜 익은 토마토에는 솔라닌 독소가 있습니다.',
      en: 'Ripe red flesh is low-cal, but green stems, leaves, and unripe fruit contain solanine.',
      ja: '完熟果肉は低カロリーですが、緑のヘタ・茎・未熟果にはソラニン毒素があります。'
    },
    notes: {
      ko: '반드시 붉게 완숙된 과육만 남기고 초록 꼭지와 잎·줄기를 100% 제거하세요.',
      en: 'Remove all green stems and leaves completely; serve only ripe red flesh.',
      ja: '緑色のヘタや茎は必ず100%取り除き、赤く完熟した果肉のみを少量与えてください。'
    }
  }
]);
