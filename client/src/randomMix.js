// Random Mix: topic list and the check-request payload for each topic.
//
// Random Mix sends the question back to `/<topic>-api/check` together with the
// player's input. The checkers do not agree on which field carries that input:
//
//   - most read `userAnswer`, and some of those treat the question's own
//     `answer` field as the reference answer;
//   - some read `answer` as the player's input (addition, quadratic, ...), so
//     sending the question unchanged with `userAnswer` made them grade the
//     question's correct answer and accept any input;
//   - fractionadd reads parsed `ansNum` / `ansDen` / `ansWhole` fields.
//
// Each topic therefore names the field its standalone quiz sends, and
// buildRandomMixCheckPayload builds the request the same way. Sending the input
// in both fields, or dropping the question's `answer`, does not work: many
// `userAnswer` checkers read the reference answer from `answer`.
//
// server/__tests__/randomMixGrading.test.js posts these payloads to the real
// checkers and fails if a wrong answer is accepted.

// Topics that work with a single text-input answer in Random Mix.
// Excluded: simul (needs x,y,z inputs), polymul (needs coefficient array),
// polyfactor (needs 4 factor inputs), primefactor (needs factor chain UI),
// qformula (needs two roots), dotprod (needs matrix grid).
export const RANDOM_MIX_TOPICS = [
  { key: 'basicarith', name: 'Origin', api: 'basicarith-api', answerField: 'answer' },
  { key: 'addition', name: 'Addition', api: 'addition-api', answerField: 'answer' },
  { key: 'quadratic', name: 'Quadratic', api: 'quadratic-api', answerField: 'answer' },
  { key: 'multiply', name: 'Multiplication', api: 'multiply-api', answerField: 'answer' },
  { key: 'sqrt', name: 'Square Root', api: 'sqrt-api' },
  { key: 'funceval', name: 'Functions', api: 'funceval-api' },
  { key: 'lineq', name: 'Line Equation', api: 'lineq-api' },
  { key: 'fractionadd', name: 'Fractions', api: 'fractionadd-api', answerFormat: 'fraction' },
  { key: 'surds', name: 'Surds', api: 'surds-api' },
  { key: 'indices', name: 'Indices', api: 'indices-api', answerField: 'answer' },
  { key: 'sequences', name: 'Sequences', api: 'sequences-api', answerField: 'answer' },
  { key: 'ratio', name: 'Ratio', api: 'ratio-api', answerField: 'answer' },
  { key: 'percent', name: 'Percentages', api: 'percent-api' },
  { key: 'sets', name: 'Sets', api: 'sets-api' },
  { key: 'trig', name: 'Trigonometry', api: 'trig-api' },
  { key: 'ineq', name: 'Inequalities', api: 'ineq-api' },
  { key: 'coordgeom', name: 'Coord. Geometry', api: 'coordgeom-api' },
  { key: 'prob', name: 'Probability', api: 'prob-api' },
  { key: 'stats', name: 'Statistics', api: 'stats-api' },
  { key: 'matrix', name: 'Matrices', api: 'matrix-api' },
  { key: 'vectors', name: 'Vectors', api: 'vectors-api' },
  { key: 'transform', name: 'Transformations', api: 'transform-api' },
  { key: 'mensur', name: 'Mensuration', api: 'mensur-api' },
  { key: 'bearings', name: 'Bearings', api: 'bearings-api' },
  { key: 'log', name: 'Logarithms', api: 'log-api' },
  { key: 'diff', name: 'Differentiation', api: 'diff-api' },
  { key: 'bases', name: 'Number Bases', api: 'bases-api' },
  { key: 'circleth', name: 'Circle Theorems', api: 'circleth-api' },
  { key: 'integ', name: 'Integration', api: 'integ-api' },
  { key: 'stdform', name: 'Standard Form', api: 'stdform-api' },
  { key: 'bounds', name: 'Bounds', api: 'bounds-api' },
  { key: 'sdt', name: 'Speed/Distance/Time', api: 'sdt-api' },
  { key: 'variation', name: 'Variation', api: 'variation-api' },
  { key: 'hcflcm', name: 'HCF & LCM', api: 'hcflcm-api' },
  { key: 'profitloss', name: 'Profit & Loss', api: 'profitloss-api' },
  { key: 'rounding', name: 'Rounding', api: 'rounding-api' },
  { key: 'binomial', name: 'Binomial Theorem', api: 'binomial-api' },
  { key: 'complex', name: 'Complex Numbers', api: 'complex-api' },
  { key: 'angles', name: 'Angles', api: 'angles-api' },
  { key: 'triangles', name: 'Triangles', api: 'triangles-api' },
  { key: 'congruence', name: 'Congruence', api: 'congruence-api' },
  { key: 'pythag', name: "Pythagoras' Theorem", api: 'pythag-api' },
  { key: 'polygons', name: 'Polygons', api: 'polygons-api' },
  { key: 'similarity', name: 'Similarity', api: 'similarity-api' },
]

/**
 * Parse a fraction typed by the player: "3/4", "2 3/4", "-5" or "5".
 * Returns { whole, num, den }, or null when the text is not a fraction
 * (or has a zero denominator).
 */
export function parseFractionInput(str) {
  const s = String(str ?? '').trim()
  if (!s) return null
  let m = s.match(/^(-?\d+)\s+(-?\d+)\/(\d+)$/)
  let parsed = null
  if (m) parsed = { whole: Number(m[1]), num: Number(m[2]), den: Number(m[3]) }
  else if ((m = s.match(/^(-?\d+)\/(\d+)$/))) parsed = { whole: 0, num: Number(m[1]), den: Number(m[2]) }
  else if ((m = s.match(/^(-?\d+)$/))) parsed = { whole: 0, num: Number(m[1]), den: 1 }
  if (!parsed || parsed.den === 0) return null
  return parsed
}

/**
 * Build the body Random Mix posts to `/<topic.api>/check` for the player's input.
 * Returns null when the input cannot be read for this topic (a fraction topic
 * given text that is not a fraction), so the caller can ask again.
 */
export function buildRandomMixCheckPayload(topic, question, input) {
  const text = String(input ?? '').trim()
  // Keep the question's fields: several userAnswer checkers read the reference
  // answer from them. Topics whose checker reads the input from `answer`
  // overwrite it below.
  const rest = { ...(question || {}) }

  if (topic.answerFormat === 'fraction') {
    const parsed = parseFractionInput(text)
    if (!parsed) return null
    const mixed = Boolean(rest.mixed)
    // A non-mixed question is graded on ansNum/ansDen only, so fold any whole part in.
    const sign = parsed.whole < 0 ? -1 : 1
    const ansNum = mixed ? parsed.num : parsed.whole * parsed.den + sign * parsed.num
    return {
      ...rest,
      op: rest.op || '+',
      mixed,
      ansWhole: mixed ? parsed.whole : 0,
      ansNum,
      ansDen: parsed.den,
      userAnswer: text,
    }
  }

  const field = topic.answerField || 'userAnswer'
  return { ...rest, [field]: text }
}
