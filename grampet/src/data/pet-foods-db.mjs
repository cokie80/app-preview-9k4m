const D = (id, brand, kcalPerKg, ko, en, ja) => ({
  id, species: 'dog', brand, kcalPerKg, names: { ko, en, ja }
});
const C = (id, brand, kcalPerKg, ko, en, ja) => ({
  id, species: 'cat', brand, kcalPerKg, names: { ko, en, ja }
});

export const PET_FOODS_DB = Object.freeze([
  // Dog (16)
  D('dog_rc_mini_indoor_adult', 'Royal Canin', 3780, '로얄캐닌 미니 인도어 어덜트', 'Royal Canin Mini Indoor Adult', 'ロイヤルカナン ミニ インドア アダルト'),
  D('dog_rc_mini_indoor_puppy', 'Royal Canin', 4080, '로얄캐닌 미니 인도어 퍼피', 'Royal Canin Mini Indoor Puppy', 'ロイヤルカナン ミニ インドア パピー'),
  D('dog_rc_mini_light', 'Royal Canin', 3310, '로얄캐닌 미니 라이트 웨이트케어', 'Royal Canin Mini Light Weight Care', 'ロイヤルカナン ミニ ライト ウェイトケア'),
  D('dog_orijen_original', 'Orijen', 3900, '오리젠 오리지널 독', 'Orijen Original Dog', 'オリジン オリジナル ドッグ'),
  D('dog_orijen_senior', 'Orijen', 3630, '오리젠 시니어 독', 'Orijen Senior Dog', 'オリジン シニア ドッグ'),
  D('dog_acana_small_adult', 'Acana', 3510, '아카나 스몰브리드 어덜트', 'Acana Small Breed Adult', 'アカナ スモールブリード アダルト'),
  D('dog_acana_freerun_duck', 'Acana', 3393, '아카나 프리런 덕', 'Acana Free-Run Duck', 'アカナ フリーランダック'),
  D('dog_acana_light_fit', 'Acana', 3070, '아카나 라이트 앤 피트', 'Acana Light & Fit', 'アカナ ライト＆フィット'),
  D('dog_now_small_adult', 'Now Fresh', 3742, '나우 프레쉬 스몰브리드 어덜트', 'Now Fresh Small Breed Adult', 'ナウフレッシュ 小型犬 アダルト'),
  D('dog_now_small_senior', 'Now Fresh', 3384, '나우 프레쉬 스몰브리드 시니어', 'Now Fresh Small Breed Senior', 'ナウフレッシュ 小型犬 シニア'),
  D('dog_harim_gf_chicken', 'Harim', 3620, '하림 더리얼 그레인프리 크런치 닭고기 어덜트', 'Harim The Real Grain-Free Chicken Adult', 'ハリム ザ・リアル チキン アダルト'),
  D('dog_hills_small_paws', "Hill's", 3720, '힐스 사이언스 다이어트 어덜트 스몰포우', "Hill's Science Diet Adult Small Paws", 'ヒルズ サイエンス・ダイエット 小型犬 成犬用'),
  D('dog_hills_light_small', "Hill's", 2987, '힐스 어덜트 라이트 스몰바이트', "Hill's Science Diet Light Small Bites", 'ヒルズ サイエンス・ダイエット ライト 小粒'),
  D('dog_farmina_lamb_mini', 'Farmina', 3920, '파미나 N&D 호박 양고기&블루베리 미니', 'Farmina N&D Pumpkin Lamb & Blueberry Mini', 'ファルミナ N&D ラム＆ブルーベリー ミニ'),
  D('dog_ziwi_beef', 'Ziwi Peak', 5500, '지위픽 에어드라이 소고기 독', 'Ziwi Peak Air-Dried Beef Dog', 'ジウィピーク エアドライ ビーフ 犬用'),
  D('dog_wellness_core_small', 'Wellness CORE', 3640, '웰니스 코어 오리지널 스몰브리드', 'Wellness CORE Original Small Breed', 'ウェルネス コア オリジナル 小型犬用'),

  // Cat (16)
  C('cat_rc_indoor_27', 'Royal Canin', 3750, '로얄캐닌 인도어 27 성묘', 'Royal Canin Indoor 27 Adult Cat', 'ロイヤルカナン インドア 成猫用'),
  C('cat_rc_kitten', 'Royal Canin', 4068, '로얄캐닌 키튼', 'Royal Canin Kitten', 'ロイヤルカナン キトン'),
  C('cat_rc_light', 'Royal Canin', 3220, '로얄캐닌 라이트 웨이트케어 캣', 'Royal Canin Light Weight Care Cat', 'ロイヤルカナン ライト ウェイトケア 猫用'),
  C('cat_rc_urinary', 'Royal Canin', 3760, '로얄캐닌 유리너리 케어', 'Royal Canin Urinary Care', 'ロイヤルカナン ユリナリーケア'),
  C('cat_orijen_original', 'Orijen', 4160, '오리젠 캣 오리지널', 'Orijen Cat & Kitten Original', 'オリジン キャット＆キトゥン'),
  C('cat_orijen_guardian8', 'Orijen', 3980, '오리젠 가디언 8', 'Orijen Guardian 8', 'オリジン ガーディアン8'),
  C('cat_acana_indoor', 'Acana', 3630, '아카나 인도어 엔트리 캣', 'Acana Indoor Entrée Cat', 'アカナ インドアエントリー キャット'),
  C('cat_acana_bountiful', 'Acana', 3760, '아카나 바운티풀 캐치', 'Acana Bountiful Catch', 'アカナ バウンティフルキャッチ'),
  C('cat_now_adult', 'Now Fresh', 3800, '나우 프레쉬 어덜트 캣', 'Now Fresh Adult Cat', 'ナウフレッシュ 成猫 アダルト'),
  C('cat_now_senior', 'Now Fresh', 3530, '나우 프레쉬 시니어 캣', 'Now Fresh Senior Cat', 'ナウフレッシュ シニア キャット'),
  C('cat_harim_gf_chicken', 'Harim', 3490, '하림 더리얼 캣 그레인프리 닭고기', 'Harim The Real Cat Grain-Free Chicken', 'ハリム ザ・リアル 猫 チキン'),
  C('cat_harim_gf_salmon', 'Harim', 3750, '하림 더리얼 캣 그레인프리 연어', 'Harim The Real Cat Grain-Free Salmon', 'ハリム ザ・リアル 猫 サーモン'),
  C('cat_hills_indoor_chicken', "Hill's", 3515, '힐스 어덜트 인도어 치킨 캣', "Hill's Science Diet Indoor Chicken Cat", 'ヒルズ インドアキャット チキン'),
  C('cat_hills_light', "Hill's", 3180, '힐스 어덜트 라이트 캣', "Hill's Science Diet Adult Light Cat", 'ヒルズ サイエンス・ダイエット ライト 猫用'),
  C('cat_farmina_prime_chicken', 'Farmina', 4120, '파미나 N&D 프라임 치킨&석류 캣', 'Farmina N&D Prime Chicken & Pomegranate Cat', 'ファルミナ N&D チキン＆ザクロ 猫用'),
  C('cat_ziwi_mackerel_lamb', 'Ziwi Peak', 5400, '지위픽 에어드라이 고등어&양고기 캣', 'Ziwi Peak Air-Dried Mackerel & Lamb Cat', 'ジウィピーク マッカロー＆ラム 猫用')
]);

export function getFoodDisplayName(food, lang = 'ko') {
  return food?.names?.[lang] || food?.names?.ko || '';
}

export function searchPetFoods({ query = '', species = 'all' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  return PET_FOODS_DB.filter((item) => {
    if (species !== 'all' && item.species !== species) return false;
    if (!q) return true;
    return (
      item.brand.toLowerCase().includes(q) ||
      item.names.ko.toLowerCase().includes(q) ||
      item.names.en.toLowerCase().includes(q) ||
      item.names.ja.toLowerCase().includes(q)
    );
  });
}
