// Shared misconception helpers extracted unchanged from PreSymbolAddition,
// NumeralDiscovery, and AdditionApp so they can be unit tested directly.

export function classifyMisconception(leftCount, rightCount, answer) {
  const concat1 = parseInt(`${leftCount}${rightCount}`, 10);
  const concat2 = parseInt(`${rightCount}${leftCount}`, 10);
  if (answer === concat1 || answer === concat2) return 'concatenation';
  if (Math.abs(answer - (leftCount + rightCount)) <= 2) return 'counting-error';
  return 'symbol-misunderstanding';
}

// Adaptive Remediation: determine redirect target from misconception list
export function resolveAdaptiveRedirect(misconceptions, currentPhase) {
  if (!misconceptions || misconceptions.length === 0) return null;
  const counts = {};
  misconceptions.forEach((m) => { counts[m] = (counts[m] || 0) + 1; });
  let majorityType = null;
  let majorityCount = 0;
  for (const [type, count] of Object.entries(counts)) {
    if (count > majorityCount) { majorityType = type; majorityCount = count; }
  }
  if (majorityCount < 2) return null; // no majority — fallback
  const redirectMap = {
    'counting-error': 'try-it',
    'concatenation': 'pre-symbol-addition',
    'symbol-misunderstanding': 'numeral-discovery',
  };
  const target = redirectMap[majorityType];
  const order = ['try-it', 'pre-symbol-addition', 'numeral-discovery'];
  if (!target || order.indexOf(target) >= order.indexOf(currentPhase)) return null;
  return target;
}
