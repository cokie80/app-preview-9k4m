export const FOOD_SAFETY_SAFE = Object.freeze([
  {
    id: 'chicken_breast',
    level: 'safe',
    kcalPer10g: 16,
    names: { ko: '무염 삶은 닭가슴살', en: 'Boiled Unsalted Chicken Breast', ja: '無塩の茹で鶏むね肉' },
    reasons: {
      ko: '소화가 잘되는 순수 고단백 보충식으로 기호성이 뛰어납니다.',
      en: 'Lean, easily digestible pure protein ideal as a healthy topper or training reward.',
      ja: '消化に優れた低脂質・高タンパクのヘルシートッピングです。'
    },
    notes: {
      ko: '뼈·껍질·기름기 없이 완전히 익혀 잘게 찢어 식힌 뒤 급여하세요.',
      en: 'Remove bones and skin, cook thoroughly with no seasoning, and shred.',
      ja: '骨・皮・脂を取り除き、味付けなしで完全に加熱してほぐして与えてください。'
    }
  },
  {
    id: 'blueberries',
    level: 'safe',
    kcalPer10g: 6,
    names: { ko: '블루베리', en: 'Blueberries', ja: 'ブルーベリー' },
    reasons: {
      ko: '안토시아닌 항산화 물질과 비타민이 풍부한 저칼로리 과일 간식입니다.',
      en: 'Low-calorie antioxidant fruit rich in anthocyanins and vitamins.',
      ja: 'アントシアニンなどの抗酸化成分が豊富な低カロリーフルーツです。'
    },
    notes: {
      ko: '깨끗이 씻어 급여하며 작은 반려동물은 살짝 으깨거나 반으로 잘라 주세요.',
      en: 'Wash well; halve or lightly mash for very small dogs or cats.',
      ja: 'よく洗い、小型犬や猫には半分に切るか軽く潰して与えてください。'
    }
  },
  {
    id: 'kabocha_pumpkin',
    level: 'safe',
    kcalPer10g: 5,
    names: { ko: '찐 단호박', en: 'Steamed Pumpkin / Kabocha', ja: '蒸しカボチャ' },
    reasons: {
      ko: '수용성 식이섬유와 베타카로틴이 풍부해 장 건강과 변비 완화에 도움을 줍니다.',
      en: 'Gentle soluble fiber and beta-carotene support healthy digestion and stools.',
      ja: '食物繊維とβカロテンが豊富で、お腹の調子を整えるのに役立ちます。'
    },
    notes: {
      ko: '단단한 껍질과 씨앗은 제거하고 노란 속살만 쪄서 식혀 주세요.',
      en: 'Remove tough rind and seeds; serve plain steamed or pureed flesh.',
      ja: '硬い皮と種を取り除き、味付けなしで蒸した実だけを与えてください。'
    }
  },
  {
    id: 'peeled_cucumber',
    level: 'safe',
    kcalPer10g: 1.5,
    names: { ko: '껍질 벗긴 오이', en: 'Peeled Cucumber', ja: '皮をむいたきゅうり' },
    reasons: {
      ko: '95% 이상이 수분인 초저칼로리 간식으로 다이어트 중인 반려동물에게 좋습니다.',
      en: 'Over 95% water and ultra-low calorie—ideal crunchy snack for weight-loss diets.',
      ja: '95%以上が水分の超低カロリーおやつで、ダイエット中にもぴったりです。'
    },
    notes: {
      ko: '소화가 쉬운 껍질 제거 상태로 얇게 썰어 수분 보충 간식으로 급여하세요.',
      en: 'Peel skin for easy digestion and slice into thin bite-sized pieces.',
      ja: '消化しやすいよう皮をむき、薄くスライスして与えてください。'
    }
  },
  {
    id: 'boiled_carrot',
    level: 'safe',
    kcalPer10g: 4,
    names: { ko: '삶은 당근', en: 'Boiled Carrot', ja: '茹で人参' },
    reasons: {
      ko: '저칼로리이면서 베타카로틴과 식이섬유가 풍부해 눈·피부 건강에 유익합니다.',
      en: 'Low-calorie source of beta-carotene and fiber supporting eye and coat health.',
      ja: '低カロリーでβカロテンや食物繊維が豊富なヘルシー野菜です。'
    },
    notes: {
      ko: '생당근은 소화가 어렵고 목에 걸릴 수 있으니 부드럽게 익혀 잘게 다져 주세요.',
      en: 'Boil or steam until soft and dice small for optimal digestibility.',
      ja: '生は消化しにくいため、柔らかく茹でて細かく刻んで与えてください。'
    }
  },
  {
    id: 'blanched_broccoli',
    level: 'safe',
    kcalPer10g: 3.5,
    names: { ko: '데친 브로콜리', en: 'Blanched Broccoli', ja: '茹でブロッコリー' },
    reasons: {
      ko: '비타민C·K와 식이섬유가 풍부하지만 과다 급여 시 이소티오시아네이트가 위를 자극할 수 있습니다.',
      en: 'Nutrient-dense low-cal veggie; keep under 10% of daily intake to avoid mild gas.',
      ja: 'ビタミンや食物繊維が豊富ですが、与えすぎはガス溜まりの原因になります。'
    },
    notes: {
      ko: '단단한 줄기보다 부드러운 꽃봉오리 위주로 소금 없이 데쳐 소량 주세요.',
      en: 'Steam florets plain without salt and chop into tiny pieces.',
      ja: '塩なしで柔らかく茹でた花蕾の部分を細かく刻んで少量与えてください。'
    }
  },
  {
    id: 'blanched_cabbage',
    level: 'safe',
    kcalPer10g: 2.5,
    names: { ko: '데친 양배추', en: 'Blanched Cabbage', ja: '茹でキャベツ' },
    reasons: {
      ko: '위 점막 보호에 좋은 비타민U와 수분이 풍부한 저칼로리 채소입니다.',
      en: 'Low-calorie vegetable rich in fiber and stomach-soothing vitamin U.',
      ja: '胃腸に優しいビタミンUや食物繊維が豊富な低カロリー野菜です。'
    },
    notes: {
      ko: '생양배추의 갑상선종 유발 성분을 줄이기 위해 반드시 끓는 물에 데쳐 급여하세요.',
      en: 'Always cook or blanch lightly rather than feeding raw to aid digestion.',
      ja: '消化を助け成分を和らげるため、必ず軽く茹でて冷ましてから与えてください。'
    }
  },
  {
    id: 'boiled_salmon',
    level: 'safe',
    kcalPer10g: 18,
    names: { ko: '무염 삶은 연어 (가시 제거)', en: 'Boiled Unsalted Salmon (Boneless)', ja: '無塩の茹で鮭（骨除去）' },
    reasons: {
      ko: '오메가-3(EPA·DHA)가 풍부해 피부·모질·관절 건강에 큰 도움을 줍니다.',
      en: 'Rich in omega-3 fatty acids (EPA/DHA) supporting skin, coat, and joints.',
      ja: 'オメガ3脂肪酸（EPA・DHA）が豊富で皮膚や被毛の健康をサポートします。'
    },
    notes: {
      ko: '생연어 기생충 위험을 피하려면 반드시 완전히 익히고 잔가시를 100% 제거하세요.',
      en: 'Always cook thoroughly to eliminate parasites and check carefully for pin bones.',
      ja: '寄生虫対策のため必ず完全加熱し、小骨を100%取り除いてください。'
    }
  },
  {
    id: 'soaked_pollack',
    level: 'safe',
    kcalPer10g: 14,
    names: { ko: '무염 불린 북어 (염분 제거)', en: 'Unsalted Soaked Dried Pollack', ja: '塩抜きした干しタラ（プゴ）' },
    reasons: {
      ko: '고단백·아미노산이 풍부해 입맛이 없거나 회복기 반려동물의 보양식으로 좋습니다.',
      en: 'Lean amino-acid-rich protein ideal for hydration and picky appetites.',
      ja: '高タンパク・低脂質で食欲不振時や体力回復のサポートに適しています。'
    },
    notes: {
      ko: '찬물에 2~3번 헹궈 염분을 완전히 빼고 가시·껍질 확인 후 푹 삶아 식혀 주세요.',
      en: 'Soak and rinse thoroughly to remove salt, verify boneless, and simmer.',
      ja: '水で十分に塩抜きし、骨がないことを確認してから煮て冷ましてください。'
    }
  },
  {
    id: 'seedless_pear',
    level: 'safe',
    kcalPer10g: 5,
    names: { ko: '씨 제거한 배', en: 'Seedless Pear', ja: '種を取った梨' },
    reasons: {
      ko: '수분이 많고 시원해 여름철 수분 간식으로 좋으며 식이섬유를 제공합니다.',
      en: 'Crisp, hydrating fruit rich in vitamin C and gentle dietary fiber.',
      ja: '水分が豊富でさっぱりした甘みがあり、水分補給のおやつに最適です。'
    },
    notes: {
      ko: '사과와 마찬가지로 씨앗·심·껍질은 제거하고 하얀 과육만 작게 썰어 주세요.',
      en: 'Remove seeds, core, and tough skin; serve small diced cubes only.',
      ja: 'りんご同様、種・芯・皮を取り除き、白い果肉のみを小さく切って与えてください。'
    }
  },
  {
    id: 'unsalted_tofu',
    level: 'safe',
    kcalPer10g: 8,
    names: { ko: '무염 데친 두부 (간수 제거)', en: 'Unsalted Blanched Tofu', ja: '無塩の湯通し豆腐' },
    reasons: {
      ko: '부드러운 식물성 단백질과 칼슘 공급원이며 칼로리가 낮습니다.',
      en: 'Soft plant-based protein and calcium option that is easy to chew.',
      ja: '柔らかい植物性タンパク質とカルシウムを含み、低カロリーです。'
    },
    notes: {
      ko: '물에 담가 간수와 염분을 뺀 뒤 살짝 데쳐 식혀 소량 급여하세요.',
      en: 'Soak and blanch to remove coagulant residue; avoid if soy-allergic.',
      ja: '水にさらしてから軽く湯通しして冷まし、大豆アレルギーがないか確認の上少量に。'
    }
  },
  {
    id: 'freeze_dried_pollack',
    level: 'safe',
    kcalPer10g: 38,
    names: { ko: '동결건조 북어트릿', en: 'Freeze-Dried Pollack Treat', ja: 'フリーズドライ タラおやつ' },
    reasons: {
      ko: '무첨가 단일 단백질 간식으로 훈련 보상과 토핑으로 매우 인기가 높습니다.',
      en: 'Single-ingredient high-protein treat great for training rewards and meal toppers.',
      ja: '無添加の単一タンパクおやつで、しつけのご褒美やトッピングに人気です。'
    },
    notes: {
      ko: '수분이 빠진 농축 칼로리(10g당 38kcal)이므로 급여량 계산에 꼭 반영하세요.',
      en: 'Nutrient-dense when dry (38 kcal per 10g); factor into daily treat allowance.',
      ja: '乾燥してカロリーが濃縮（10gあたり38kcal）されているため与えすぎに注意。'
    }
  }
]);
