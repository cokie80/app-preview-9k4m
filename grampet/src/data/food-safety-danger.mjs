const D = (id, ko, en, ja, rKo, rEn, rJa, nKo, nEn, nJa) => ({
  id,
  level: 'danger',
  kcalPer10g: null,
  names: { ko, en, ja },
  reasons: { ko: rKo, en: rEn, ja: rJa },
  notes: { ko: nKo, en: nEn, ja: nJa }
});

export const FOOD_SAFETY_DANGER = Object.freeze([
  D(
    'grapes_raisins',
    '포도·샤인머스캣·건포도',
    'Grapes, Shine Muscat & Raisins',
    'ブドウ・シャインマスカット・レーズン',
    '주석산(타르타르산) 성분이 급성 신부전과 요독증을 유발할 수 있습니다.',
    'Tartaric acid can trigger sudden acute kidney failure even in small amounts.',
    '酒石酸により少量でも急性腎不全を引き起こす危険があります。',
    '건포도·포도즙·빵 속 건포도까지 소량이라도 즉시 동물병원 응급 진료가 필요합니다.',
    'Avoid raisins, grape juice, and baked goods. Seek emergency vet care immediately if ingested.',
    'レーズンや果汁を含むパンも厳禁。誤食時はすぐ動物病院へ。'
  ),
  D(
    'chocolate_cocoa',
    '초콜릿·코코아',
    'Chocolate & Cocoa',
    'チョコレート・ココア',
    '테오브로민과 카페인이 심박수 급상승, 부정맥, 경련·신경 독성을 일으킵니다.',
    'Theobromine and caffeine cause tachycardia, arrhythmias, tremors, and seizures.',
    'テオブロミンとカフェインが心拍異常・痙攣・神経中毒を起こします。',
    '다크 초콜릿·베이킹 코코아 파우더일수록 치명적이며 구토·떨림 시 즉시 응급 내원하세요.',
    'Dark and baking chocolate carry the highest toxicity. Contact a vet immediately.',
    'ダークチョコやココアパウダーは特に危険。誤食時はすぐ受診してください。'
  ),
  D(
    'xylitol',
    '자일리톨 (인공감미료)',
    'Xylitol (Birch Sugar)',
    'キシリトール（甘味料）',
    '강아지에서 인슐린을 급격히 분비시켜 치명적 급성 저혈당과 간괴사를 유발합니다.',
    'Triggers massive insulin release in dogs, causing acute hypoglycemia and liver failure.',
    '犬ではインスリンが急上昇し、急性低血糖や肝壊死を引き起こします。',
    '무설탕 껌·사탕·치약·일부 땅콩버터 성분표를 반드시 확인하세요.',
    'Check labels on sugar-free gum, candy, toothpaste, and some peanut butters.',
    'ガム・歯磨き粉・一部のピーナッツバターの成分表示を必ず確認してください。'
  ),
  D(
    'allium_onion_garlic',
    '양파·마늘·대파·부추',
    'Onion, Garlic, Scallion & Chives',
    '玉ねぎ・ニンニク・長ネギ・ニラ',
    '유기황화합물이 적혈구를 파괴해 용혈성 빈혈과 혈뇨·호흡곤란을 일으킵니다.',
    'Organosulfur compounds destroy red blood cells, causing hemolytic anemia.',
    '有機硫黄化合物が赤血球を破壊し、溶血性貧血を引き起こします。',
    '익히거나 국물에 우러난 양파·마늘가루가 들어간 사람 음식도 모두 위험합니다.',
    'Cooked, powdered, or broth-infused alliums remain equally toxic.',
    '加熱した料理やスープの出汁、ガーリックパウダーも同様に危険です。'
  ),
  D(
    'lilies',
    '백합과 꽃·잎·화병물',
    'Lilies (Flower, Leaf & Vase Water)',
    'ユリ科の花・葉・花瓶の水',
    '고양이는 꽃가루를 핥거나 화병 물을 마시는 극소량 접촉만으로도 치명적 급성 신부전이 옵니다.',
    'Extremely lethal to cats: even pollen on fur or vase water causes fatal acute kidney failure.',
    '猫は花粉を舐めたり花瓶の水を飲むだけでも致死的な急性腎不全を起こします。',
    '반려묘 가정에는 백합·카사블랑카·원추리 꽃다발 자체를 들이지 마세요.',
    'Never keep true lilies or daylilies in a cat household.',
    '猫のいる家庭にはユリ類の花束を持ち込まないでください。'
  ),
  D(
    'macadamia_nuts',
    '마카다미아 너트',
    'Macadamia Nuts',
    'マカダミアナッツ',
    '섭취 12시간 이내 뒷다리(후지) 마비, 근육 떨림, 고열, 구토를 유발합니다.',
    'Causes hind-leg weakness or paralysis, tremors, hyperthermia, and vomiting.',
    '摂取後12時間以内に後肢の麻痺・震え・高熱・嘔吐を引き起こします。',
    '초콜릿 코팅 마카다미아 쿠키·견과류 믹스를 특히 주의하세요.',
    'Watch out for cookies and mixed nut snacks, especially chocolate-covered ones.',
    'クッキーやミックスナッツ、チョコ掛けのお菓子に注意。'
  ),
  D(
    'avocado',
    '아보카도',
    'Avocado',
    'アボカド',
    '퍼신(Persin) 독소와 높은 지방 함량으로 구토·설사·췌장염 및 심근 손상 위험이 있습니다.',
    'Contains persin toxin and high fat that can trigger GI distress, pancreatitis, or myocardial injury.',
    'ペルシン毒素と高脂質により嘔吐・下痢・膵炎・心筋障害のリスクがあります。',
    '껍질과 씨앗에는 독성이 더 높고 씨 삼킴 시 장폐색 위험도 큽니다.',
    'Skin and pit hold higher persin levels and pose a severe choking/obstruction hazard.',
    '皮や種は特に毒性が強く、丸飲みによる腸閉塞の危険もあります。'
  ),
  D(
    'cooked_bones',
    '익힌 닭뼈·족발뼈·갈비뼈',
    'Cooked Chicken & Pork Bones',
    '加熱した鶏の骨・豚足・スペアリブの骨',
    '열을 가한 뼈는 바늘처럼 날카롭게 쪼개져 식도·위장 천공 및 장폐색을 일으킵니다.',
    'Cooked bones splinter into sharp shards that can puncture the esophagus, stomach, or intestines.',
    '加熱した骨は鋭く割れて食道や胃腸の穿孔・腸閉塞を起こします。',
    '치킨·삼계탕·족발 뼈는 쓰레기통 뚜껑까지 밀폐해 접근을 막아주세요.',
    'Dispose of cooked meat bones in a secure, pet-proof bin.',
    'チキンの骨などはペットが開けられない蓋付きゴミ箱に捨ててください。'
  ),
  D(
    'alcohol_raw_dough',
    '알코올·발효 생빵반죽',
    'Alcohol & Raw Yeast Dough',
    'アルコール・生パン生地',
    '에탄올 중독·호흡 억제와 함께 이스트 반죽은 위 속에서 팽창하며 알코올을 생성합니다.',
    'Causes ethanol poisoning and respiratory depression; yeast dough expands in the stomach and ferments.',
    'アルコール中毒に加え、生パン生地は胃内で膨張し発酵してエタノールを発生させます。',
    '맥주·와인·막걸리뿐 아니라 홈베이킹 발효 반죽도 절대 닿지 않게 보관하세요.',
    'Keep all alcoholic drinks and rising bread dough strictly out of reach.',
    'お酒だけでなく、パン作りの発酵中の生地も届かない場所に保管を。'
  ),
  D(
    'coffee_caffeine',
    '커피·카페인·녹차·에너지음료',
    'Coffee, Caffeine & Energy Drinks',
    'コーヒー・カフェイン・緑茶・栄養ドリンク',
    '메틸잔틴 계열 카페인이 중추신경 과흥분, 부정맥, 발작을 유발합니다.',
    'Methylxanthines overstimulate the nervous system, causing arrhythmias and seizures.',
    'カフェインが中枢神経を過剰刺激し、不整脈や発作を引き起こします。',
    '원두 찌꺼기·티백·말차 아이스크림·초콜릿 음료도 주의가 필요합니다.',
    'Includes coffee grounds, tea bags, matcha desserts, and energy shots.',
    'コーヒーかす・ティーバッグ・抹茶スイーツも危険です。'
  ),
  D(
    'human_painkillers',
    '사람 진통제 (타이레놀·이부프로펜)',
    'Human Painkillers (Acetaminophen / Ibuprofen)',
    '人用鎮痛剤（アセトアミノフェン・イブプロフェン）',
    '고양이는 아세트아미노펜 해독 효소가 없어 단 한 알로도 치명적이며 강아지는 위궤양·신부전을 일으킵니다.',
    'Lethal to cats (lacks glucuronidation enzymes) and causes severe ulcers/kidney failure in dogs.',
    '猫は解毒酵素がなく1錠でも致死的、犬でも胃潰瘍や腎不全を起こします。',
    '사람 감기약·진통제는 절대 임의 급여하지 말고 밀폐 약통에 보관하세요.',
    'Never medicate pets with human OTC painkillers; store securely.',
    '人用の風邪薬・鎮痛剤は絶対に与えず、密閉して保管してください。'
  ),
  D(
    'stone_fruit_pits',
    '복숭아·자두·체리·살구 씨앗',
    'Peach, Plum & Cherry Pits',
    '桃・プラム・さくらんぼの種',
    '씨앗 속 아미그달린이 시안화물 독성을 내며 단단한 씨가 장폐색을 일으킵니다.',
    'Pits contain cyanogenic glycosides (cyanide) and can obstruct the intestinal tract.',
    '種に含まれるアミグダリンが青酸中毒を招き、丸飲みで腸閉塞を起こします。',
    '핵과류 과일은 씨와 껍질을 완전히 제거하지 않았다면 주지 마세요.',
    'Never leave pits or cores where pets can chew or swallow them.',
    '種や芯を誤食しないよう、食べ残しはすぐ片付けてください。'
  ),
  D(
    'raw_pork',
    '생돼지고기',
    'Raw Pork',
    '生の豚肉',
    '선모충 등 기생충과 살모넬라·오제스키병(가성광견병) 감염 위험이 있습니다.',
    'Carries risk of Trichinella parasites, Salmonella, and Aujeszky’s disease.',
    '寄生虫やサルモネラ菌、オーエスキー病（偽狂犬病）感染の危険があります。',
    '돼지고기를 급여할 때는 양념 없이 속까지 완전히 익힌 살코기만 소량 고려하세요.',
    'Always cook pork thoroughly and avoid fatty or seasoned cuts.',
    '豚肉を与える場合は味付けなしで中心まで完全に加熱してください。'
  ),
  D(
    'salty_ham_sausage',
    '짠 사람용 햄·소시지·베이컨',
    'Salty Human Ham, Sausage & Bacon',
    '塩分の強い人用ハム・ソーセージ',
    '과도한 나트륨과 아질산염, 숨겨진 마늘·양파 시즈닝, 고지방이 췌장염·나트륨 중독을 부릅니다.',
    'Excess sodium, preservatives, hidden onion/garlic powder, and fat trigger pancreatitis.',
    '過剰な塩分や発色剤、隠し味のニンニク・玉ねぎ成分が膵炎や塩分中毒を招きます。',
    '강아지·고양이 전용 무염 간식으로 대체해 주세요.',
    'Use unsalted, pet-specific meat treats instead.',
    'ペット専用の無塩おやつで代用してください。'
  )
]);
