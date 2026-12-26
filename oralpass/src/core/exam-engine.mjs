/**
 * 순수 구술 면접·해부학 퀴즈 로직 엔진 (브라우저 & Node.js 겸용)
 */

export function shuffleArray(items, rng = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function isQuestionAccessible(question, unlocked = false) {
  if (!question) return false;
  return Boolean(unlocked || question.isFree);
}

function pickFromTrack(questions, track, count, unlocked, rng) {
  const trackPool = questions.filter((q) => q.track === track);
  if (unlocked) {
    return shuffleArray(trackPool, rng).slice(0, count);
  }
  const freePool = shuffleArray(
    trackPool.filter((q) => q.isFree),
    rng
  );
  if (freePool.length >= count) {
    return freePool.slice(0, count);
  }
  // 무료 모의면접 1회 체험 시 무료 문항이 부족한 트랙은 트랙 내 체험 문항으로 보충
  const freeIds = new Set(freePool.map((q) => q.id));
  const restPool = shuffleArray(
    trackPool.filter((q) => !freeIds.has(q.id)),
    rng
  );
  return [...freePool, ...restPool].slice(0, count);
}

/**
 * 실전 모의면접 4문항(총 100점 배점) 추첨
 * - mode === 'kspo': 규정 2문항 + 지도방법 2문항
 * - mode === 'pilates': 필라테스 구술·큐잉 4문항
 */
export function drawMockExamQuestions(questions, mode = 'kspo', unlocked = false, rng = Math.random) {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error('출제할 기출문항 목록이 비어 있습니다.');
  }
  if (mode === 'pilates') {
    return pickFromTrack(questions, 'pilates', 4, unlocked, rng);
  }
  const rules = pickFromTrack(questions, 'kspo_rule', 2, unlocked, rng);
  const methods = pickFromTrack(questions, 'kspo_method', 2, unlocked, rng);
  return [...rules, ...methods];
}

/**
 * 체크된 필수 키워드 비율에 따른 문항 점수 계산 (기본 만점 25점)
 */
export function scoreQuestionByKeywords(totalKeywords, checkedCount, maxPoints = 25) {
  if (!Number.isFinite(totalKeywords) || totalKeywords <= 0) return 0;
  const safeChecked = Math.max(0, Math.min(totalKeywords, Number(checkedCount) || 0));
  const raw = (safeChecked / totalKeywords) * maxPoints;
  return Number(raw.toFixed(2));
}

/**
 * 모의면접 4문항 합산 및 합격 판정 (70점 이상 합격)
 */
export function evaluateMockExam(questionScores, passThreshold = 70) {
  const entries = Array.isArray(questionScores) ? questionScores : [];
  const normalized = entries.map((item, idx) => {
    if (typeof item === 'number') {
      return {
        track: 'general',
        categoryLabel: `문항 ${idx + 1}`,
        score: Math.max(0, item),
        maxPoints: 25
      };
    }
    return {
      track: item?.track || 'general',
      categoryLabel: item?.categoryLabel || `문항 ${idx + 1}`,
      score: Math.max(0, Number(item?.score) || 0),
      maxPoints: Number(item?.maxPoints) || 25
    };
  });

  const rawTotal = normalized.reduce((acc, cur) => acc + cur.score, 0);
  const totalScore = Number(rawTotal.toFixed(1));
  const maxTotalScore = normalized.reduce((acc, cur) => acc + cur.maxPoints, 0) || 100;
  const passed = totalScore >= passThreshold;

  const trackMap = new Map();
  for (const item of normalized) {
    const prev = trackMap.get(item.track) || {
      track: item.track,
      label: item.categoryLabel,
      score: 0,
      maxPoints: 0,
      count: 0
    };
    prev.score = Number((prev.score + item.score).toFixed(1));
    prev.maxPoints += item.maxPoints;
    prev.count += 1;
    trackMap.set(item.track, prev);
  }

  const trackBreakdown = Array.from(trackMap.values()).map((t) => ({
    ...t,
    rate: t.maxPoints > 0 ? Math.round((t.score / t.maxPoints) * 100) : 0
  }));

  const weakest = [...trackBreakdown].sort((a, b) => a.rate - b.rate)[0];
  let feedback = passed
    ? '합격 기준(70점)을 넘겼습니다! 두괄식 첫 문장과 필수 키워드 발화를 실전처럼 유지하세요.'
    : '합격 기준(70점)에 조금 못 미쳤습니다. 놓친 키워드를 북마크해 30초 구술로 반복 연습하세요.';

  if (!passed && weakest && weakest.rate < 70) {
    feedback = `${weakest.label} 영역(${weakest.rate}%) 보완이 필요합니다. 해당 영역 모범 답변을 소리 내어 3회 따라 읽어보세요.`;
  }

  return {
    totalScore,
    maxTotalScore,
    passThreshold,
    passed,
    trackBreakdown,
    feedback
  };
}

function formatOptionLabel(card, mode) {
  if (mode === 'new_to_old') {
    return `${card.oldTerm} (${card.engTerm})`;
  }
  if (mode === 'old_to_new') {
    return `${card.newTerm} (${card.engTerm})`;
  }
  return `${card.newTerm} (${card.oldTerm})`;
}

/**
 * 해부학 4지선다 스피드 퀴즈 생성 (중복 보기 0건 보장)
 * - quizType: 'term_match' | 'function_match'
 */
export function generateAnatomyQuiz(cards, quizType = 'term_match', count = 10, rng = Math.random) {
  if (!Array.isArray(cards) || cards.length < 4) {
    throw new Error('4지선다 퀴즈를 생성하려면 최소 4장의 해부학 카드가 필요합니다.');
  }

  const eligiblePool = quizType === 'term_match'
    ? cards.filter((card) => String(card.newTerm || '').trim() !== String(card.oldTerm || '').trim())
    : cards;

  if (eligiblePool.length === 0) {
    throw new Error('출제 가능한 해부학 카드가 없습니다.');
  }

  const targets = shuffleArray(eligiblePool, rng).slice(0, Math.min(count, eligiblePool.length));

  return targets.map((target, index) => {
    const mode =
      quizType === 'term_match'
        ? index % 2 === 0
          ? 'new_to_old'
          : 'old_to_new'
        : 'function_match';

    const correctLabel = formatOptionLabel(target, mode);
    const distractors = [];
    const usedLabels = new Set([correctLabel]);

    for (const candidate of shuffleArray(cards, rng)) {
      if (candidate.id === target.id) continue;
      const label = formatOptionLabel(candidate, mode);
      if (usedLabels.has(label)) continue;
      usedLabels.add(label);
      distractors.push({ id: candidate.id, label, isCorrect: false });
      if (distractors.length === 3) break;
    }

    const options = shuffleArray(
      [{ id: target.id, label: correctLabel, isCorrect: true }, ...distractors],
      rng
    );

    let prompt = '';
    let hint = '';
    if (mode === 'new_to_old') {
      prompt = `신용어 「${target.newTerm}」에 해당하는 구용어·영문은?`;
      hint = `주요 작용: ${target.action}`;
    } else if (mode === 'old_to_new') {
      prompt = `구용어 「${target.oldTerm}」의 대한해부학회 신용어·영문은?`;
      hint = `대표 동작: ${target.exercise}`;
    } else {
      prompt = `다음 설명에 해당하는 근육·해부학 용어는?\n"${target.action}"`;
      hint = `기시/기준: ${target.origin}`;
    }

    return {
      id: `quiz_${index + 1}_${target.id}`,
      cardId: target.id,
      quizType: mode,
      prompt,
      hint,
      options,
      answerId: target.id,
      explanation: `${target.newTerm}(구: ${target.oldTerm}, ${target.engTerm}) · 기시: ${target.origin} · 정지: ${target.insertion}`
    };
  });
}
