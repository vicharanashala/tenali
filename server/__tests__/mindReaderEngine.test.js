'use strict';

import { describe, it, expect } from 'vitest';

// Independent unit tests for server/mindReaderEngine.js

const { QUESTIONS, CONCEPTS } = require('../mindReaderKB');
const {
  runInference,
  entropy,
  likelihood,
  informationGain,
  expectedRemainingCandidates,
  definitiveness,
  groupTiebreakScore,
  selectBestQuestion,
  ENGINE_CONFIG,
  CONFIDENCE_THRESHOLD,
  LIKELIHOOD,
} = require('../mindReaderEngine');

function perfectAnswers(conceptId) {
  const c = CONCEPTS.find((x) => x.id === conceptId);
  if (!c) throw new Error(`Unknown concept: ${conceptId}`);
  const map = {};
  for (const [qId, val] of Object.entries(c.answers)) {
    map[qId] = val === true ? 'yes' : val === false ? 'no' : 'dontknow';
  }
  return map;
}

describe('Mind Reader inference engine', () => {
  it('computes entropy accurately', () => {
    expect(Math.abs(entropy([1.0]))).toBeLessThan(1e-9);
    expect(Math.abs(entropy([0.5, 0.5]) - 1.0)).toBeLessThan(1e-9);
    expect(Math.abs(entropy([0.25, 0.25, 0.25, 0.25]) - 2.0)).toBeLessThan(1e-6);
    expect(entropy([0, 1])).toBe(0);
  });

  it('returns expected Bayesian likelihood constants', () => {
    expect(likelihood('yes', true)).toBe(LIKELIHOOD.YES_TRUE);
    expect(likelihood('yes', false)).toBe(LIKELIHOOD.YES_FALSE);
    expect(likelihood('yes', null)).toBe(LIKELIHOOD.YES_NULL);
    expect(likelihood('no', true)).toBe(LIKELIHOOD.NO_TRUE);
    expect(likelihood('no', false)).toBe(LIKELIHOOD.NO_FALSE);
    expect(likelihood('no', null)).toBe(LIKELIHOOD.NO_NULL);
    expect(likelihood('dontknow', true)).toBe(LIKELIHOOD.DK_ANY);
    expect(likelihood('dontknow', false)).toBe(LIKELIHOOD.DK_ANY);
    expect(likelihood('dontknow', null)).toBe(LIKELIHOOD.DK_ANY);
  });

  it('scores higher information gain for discriminating questions', () => {
    const miniCandidates = [
      { id: 'c1', answers: { q1: true, q2: false } },
      { id: 'c2', answers: { q1: false, q2: false } },
    ];
    const miniProbs = { c1: 0.5, c2: 0.5 };
    const H = entropy([0.5, 0.5]);
    const ig1 = informationGain(miniCandidates, miniProbs, 'q1', H);
    const ig2 = informationGain(miniCandidates, miniProbs, 'q2', H);
    expect(ig1).toBeGreaterThan(ig2);
    expect(ig1).toBeGreaterThan(0);
    expect(Math.abs(ig2)).toBeLessThan(1e-9);
  });

  it.each(CONCEPTS.map((c) => c.id))(
    'converges on %s within 20 questions given perfect answers',
    (targetConceptId) => {
      const answerMap = perfectAnswers(targetConceptId);
      const history = [];
      let predicted = null;

      for (let step = 0; step < 20; step++) {
        const result = runInference(CONCEPTS, QUESTIONS, history, []);
        expect(result.error).toBeUndefined();
        expect(result.confidence).toBeGreaterThanOrEqual(0);
        expect(result.confidence).toBeLessThanOrEqual(1);
        expect(result.remainingCount).toBeGreaterThanOrEqual(1);

        if (result.prediction) {
          predicted = result.prediction;
          break;
        }

        const q = result.nextQuestion;
        expect(q && q.id && q.text).toBeTruthy();
        history.push({ questionId: q.id, answer: answerMap[q.id] || 'dontknow' });
      }

      expect(predicted).toBeTruthy();
      expect(predicted.id).toBe(targetConceptId);
      expect(Array.isArray(predicted.reasoning)).toBe(true);
    }
  );

  it('handles empty history, impossible history, and incorrectPredictions', () => {
    const initial = runInference(CONCEPTS, QUESTIONS, [], []);
    expect(initial.error).toBeUndefined();
    expect(initial.nextQuestion).toBeTruthy();
    expect(initial.prediction).toBeUndefined();
    expect(initial.remainingCount).toBe(CONCEPTS.length);
    expect(initial.confidence).toBeCloseTo(0, 9);
    expect(['q_geometry', 'q_algebra', 'q_statistics', 'q_number', 'q_operation']).toContain(
      initial.nextQuestion.id
    );

    const impossible = runInference(
      CONCEPTS,
      QUESTIONS,
      [
        { questionId: 'q_geometry', answer: 'yes' },
        { questionId: 'q_geometry', answer: 'no' },
      ],
      []
    );
    expect(impossible.error).toBeDefined();

    const allExceptMean = CONCEPTS.filter((c) => c.id !== 'mean').map((c) => c.name);
    const single = runInference(CONCEPTS, QUESTIONS, [], allExceptMean);
    expect(single.prediction?.id).toBe('mean');
    expect(single.confidence).toBe(1);

    const noneLeft = runInference(CONCEPTS, QUESTIONS, [], CONCEPTS.map((c) => c.name));
    expect(noneLeft.error).toBeDefined();
  });

  it('has unique answer vectors across all concepts in KB', () => {
    const seen = new Set();
    for (const c of CONCEPTS) {
      const vector = QUESTIONS.map((q) => `${q.id}:${c.answers[q.id]}`).join(',');
      expect(seen.has(vector)).toBe(false);
      seen.add(vector);
    }
  });

  it('respects ENGINE_CONFIG overrides, ERC, tiebreak, DK decay, and similarConcepts', () => {
    const origTie = ENGINE_CONFIG.tieThreshold;
    let rTie;
    try {
      ENGINE_CONFIG.tieThreshold = 0.99;
      rTie = runInference(CONCEPTS, QUESTIONS, [], []);
    } finally {
      ENGINE_CONFIG.tieThreshold = origTie;
    }
    expect(rTie.error).toBeUndefined();
    expect(rTie.nextQuestion).toBeTruthy();

    const miniC = [
      { id: 'ec1', answers: { q_sep: true, q_same: true } },
      { id: 'ec2', answers: { q_sep: false, q_same: true } },
    ];
    const ercSep = expectedRemainingCandidates(miniC, { ec1: 0.5, ec2: 0.5 }, 'q_sep');
    const ercSame = expectedRemainingCandidates(miniC, { ec1: 0.5, ec2: 0.5 }, 'q_same');
    expect(ercSep).toBeLessThan(miniC.length);
    expect(ercSame).toBeGreaterThanOrEqual(ercSep);

    const tieCandidates = [
      { id: 'ct1', answers: { q_sep: true, q_partial: true, q_none: true } },
      { id: 'ct2', answers: { q_sep: false, q_partial: false, q_none: true } },
      { id: 'ct3', answers: { q_sep: null, q_partial: true, q_none: true } },
    ];
    const tieRes = selectBestQuestion(
      tieCandidates,
      { ct1: 0.36, ct2: 0.33, ct3: 0.31 },
      [
        { id: 'q_sep', text: 'Separator' },
        { id: 'q_partial', text: 'Partial' },
        { id: 'q_none', text: 'None' },
      ]
    );
    expect(tieRes.inTiebreakMode).toBe(true);
    expect(tieRes.question.id).not.toBe('q_none');
    expect(groupTiebreakScore({ id: 'q_none' }, tieCandidates)).toBeCloseTo(0, 9);
    expect(groupTiebreakScore({ id: 'q_sep' }, tieCandidates)).toBeGreaterThan(0.5);

    const defA = definitiveness({ id: 'q_def' }, [
      { id: 'd1', answers: { q_def: true } },
      { id: 'd2', answers: { q_def: false } },
    ]);
    const defB = definitiveness({ id: 'q_amb' }, [
      { id: 'd1', answers: { q_amb: null } },
      { id: 'd2', answers: { q_amb: false } },
    ]);
    expect(defA).toBeGreaterThan(defB);
  });

  it('converges on HCF after Prime Number is rejected and annotates missed distinguishing questions', () => {
    const hcfMap = perfectAnswers('hcf');
    const history = [];
    let gotHcf = false;
    for (let i = 0; i < 20; i++) {
      const r = runInference(CONCEPTS, QUESTIONS, history, ['Prime Number']);
      if (r.error) break;
      if (r.prediction) {
        gotHcf = r.prediction.id === 'hcf';
        break;
      }
      history.push({ questionId: r.nextQuestion.id, answer: hcfMap[r.nextQuestion.id] || 'dontknow' });
    }
    expect(gotHcf).toBe(true);

    const hcfConcept = CONCEPTS.find((c) => c.id === 'hcf');
    const withoutMultiple = QUESTIONS.filter((q) => q.id !== 'q_multiple').map((q) => ({
      questionId: q.id,
      answer: hcfConcept.answers[q.id] === true ? 'yes' : hcfConcept.answers[q.id] === false ? 'no' : 'dontknow',
    }));
    const resGap = runInference(CONCEPTS, QUESTIONS, withoutMultiple, ['LCM (Lowest Common Multiple)']);
    const lcmEntry = resGap.prediction?.similarConcepts?.find((e) => e.id === 'lcm');
    expect(lcmEntry).toBeDefined();
    expect(lcmEntry.wereAsked).toBe(false);
    expect(lcmEntry.missedQuestions).toContain('q_multiple');
  });

  it('handles edge helpers, CONFIDENCE_THRESHOLD, null KB softness, and DK decay', () => {
    expect(CONFIDENCE_THRESHOLD).toBe(ENGINE_CONFIG.unambiguousLeaderProb);
    expect(selectBestQuestion([], {}, [])).toBeNull();
    expect(definitiveness({ id: 'q1' }, [])).toBe(0);
    expect(groupTiebreakScore({ id: 'q1' }, [{ id: 'only', answers: { q1: true } }])).toBe(0);

    // Null KB answers survive both 'yes' and 'no' without strict elimination
    const softConcepts = [
      { id: 's1', name: 'Soft One', answers: { q1: null, q2: true } },
      { id: 's2', name: 'Strict Two', answers: { q1: false, q2: false } },
      { id: 's3', name: 'True Three', answers: { q1: true, q2: false } },
    ];
    const softQuestions = [
      { id: 'q1', text: 'Q1?' },
      { id: 'q2', text: 'Q2?' },
    ];
    const afterYes = runInference(
      softConcepts,
      softQuestions,
      [{ questionId: 'q1', answer: 'yes' }],
      []
    );
    expect(afterYes.error).toBeUndefined();
    expect(afterYes.remainingCount).toBe(2);
    expect(afterYes.isFinalQuestion).toBe(true);

    // dkDecay scales reported confidence when multiple candidates remain
    const dkHistory = [
      { questionId: 'q1', answer: 'yes' },
      { questionId: 'q2', answer: 'dontknow' },
    ];
    const origDecay = ENGINE_CONFIG.dkDecay;
    let withDecay;
    let withoutDecay;
    try {
      withDecay = runInference(
        softConcepts,
        [...softQuestions, { id: 'q3', text: 'Q3?' }],
        dkHistory,
        []
      );
      ENGINE_CONFIG.dkDecay = 1.0;
      withoutDecay = runInference(
        softConcepts,
        [...softQuestions, { id: 'q3', text: 'Q3?' }],
        dkHistory,
        []
      );
    } finally {
      ENGINE_CONFIG.dkDecay = origDecay;
    }
    expect(withDecay.confidence).toBeCloseTo(withoutDecay.confidence * origDecay, 9);

    // With high dkCount, selectBestQuestion prefers definitive questions over null-heavy ones
    const dkPrefCandidates = [
      { id: 'c1', answers: { q_def: true, q_amb: true } },
      { id: 'c2', answers: { q_def: false, q_amb: null } },
    ];
    const dkPrefSel = selectBestQuestion(
      dkPrefCandidates,
      { c1: 0.70, c2: 0.30 },
      [
        { id: 'q_amb', text: 'Ambiguous?' },
        { id: 'q_def', text: 'Definite?' },
      ],
      [],
      5
    );
    expect(dkPrefSel.question.id).toBe('q_def');
  });

  it('triggers noMoreQuestions (+ ambiguousPartners), noInformationGain, unambiguousLeader, and smallPoolEarlyGuess gates', () => {
    // (b) noMoreQuestions + ambiguousPartners when identical answer vectors exhaust all questions
    const dupConcepts = [
      { id: 'd1', name: 'Concept Alpha', answers: { q1: true } },
      { id: 'd2', name: 'Concept Beta', answers: { q1: true } },
    ];
    const dupRes = runInference(
      dupConcepts,
      [{ id: 'q1', text: 'Q1?' }],
      [{ questionId: 'q1', answer: 'yes' }],
      []
    );
    expect(dupRes.prediction).toBeDefined();
    expect(dupRes.prediction.id).toBe('d1');
    expect(dupRes.prediction.ambiguousPartners).toEqual(['Concept Beta']);

    // (c) noInformationGain predicts immediately when remaining questions cannot split survivors
    const zeroIgConcepts = [
      { id: 'z1', name: 'Z1', answers: { q1: true, q2: true } },
      { id: 'z2', name: 'Z2', answers: { q1: null, q2: true } },
    ];
    const zeroIgRes = runInference(
      zeroIgConcepts,
      [{ id: 'q1', text: 'Q1?' }, { id: 'q2', text: 'Q2?' }],
      [{ questionId: 'q1', answer: 'yes' }],
      []
    );
    expect(zeroIgRes.prediction).toBeDefined();
    expect(zeroIgRes.prediction.id).toBe('z1');
    expect(zeroIgRes.nextQuestion).toBeUndefined();

    // (d) unambiguousLeader fires even with positive remaining IG when top-N are unseparated
    const leaderQuestions = [
      { id: 'q1', text: 'Q1?' },
      { id: 'q2', text: 'Q2?' },
      { id: 'q3', text: 'Q3?' },
      { id: 'q4', text: 'Q4?' },
      { id: 'q5', text: 'Q5?' },
      { id: 'q6', text: 'Q6?' },
      { id: 'q_rem', text: 'Remaining?' },
    ];
    const allTrue = { q1: true, q2: true, q3: true, q4: true, q5: true, q6: true, q_rem: true };
    const allNullSameRem = { q1: null, q2: null, q3: null, q4: null, q5: null, q6: null, q_rem: true };
    const allNullDiffRem = { q1: null, q2: null, q3: null, q4: null, q5: null, q6: null, q_rem: false };
    const leaderConcepts = [
      { id: 'lead', name: 'Leader', answers: allTrue },
      { id: 'trail1', name: 'Trail 1', answers: allNullSameRem },
      { id: 'trail2', name: 'Trail 2', answers: allNullSameRem },
      { id: 'trail3', name: 'Trail 3', answers: allNullDiffRem },
    ];
    const leaderHistory = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'].map((questionId) => ({
      questionId,
      answer: 'yes',
    }));
    const leaderRes = runInference(leaderConcepts, leaderQuestions, leaderHistory, []);
    expect(leaderRes.prediction).toBeDefined();
    expect(leaderRes.prediction.id).toBe('lead');
    expect(leaderRes.remainingCount).toBe(4);

    // (e) smallPoolEarlyGuess fires when pool <= 3, gap > 0.40, and remaining question score < 0.25
    const smallPoolConcepts = [
      { id: 'sp1', name: 'SP One', answers: { q1: true, q2: true, q3: true, q_rem: null } },
      { id: 'sp2', name: 'SP Two', answers: { q1: null, q2: null, q3: null, q_rem: false } },
    ];
    const smallPoolQuestions = [
      { id: 'q1', text: 'Q1?' },
      { id: 'q2', text: 'Q2?' },
      { id: 'q3', text: 'Q3?' },
      { id: 'q_rem', text: 'Weak?' },
    ];
    const smallPoolRes = runInference(
      smallPoolConcepts,
      smallPoolQuestions,
      [
        { questionId: 'q1', answer: 'yes' },
        { questionId: 'q2', answer: 'yes' },
        { questionId: 'q3', answer: 'yes' },
      ],
      []
    );
    expect(smallPoolRes.prediction).toBeDefined();
    expect(smallPoolRes.prediction.id).toBe('sp1');
    expect(smallPoolRes.remainingCount).toBe(2);
  });
});
