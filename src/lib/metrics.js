// Pure error metrics with guards for zero division and empty inputs.

function alignPairs(actual = [], predicted = []) {
  const length = Math.min(actual.length, predicted.length);
  const pairs = [];
  for (let index = 0; index < length; index += 1) {
    const a = actual[index];
    const p = predicted[index];
    if (Number.isFinite(a) && Number.isFinite(p)) pairs.push([a, p]);
  }
  return pairs;
}

export function mape(actual = [], predicted = []) {
  const pairs = alignPairs(actual, predicted).filter(([a]) => a !== 0);
  if (pairs.length === 0) return 0;
  const total = pairs.reduce((sum, [a, p]) => sum + Math.abs((a - p) / a), 0);
  return total / pairs.length;
}

export function rmse(actual = [], predicted = []) {
  const pairs = alignPairs(actual, predicted);
  if (pairs.length === 0) return 0;
  const total = pairs.reduce((sum, [a, p]) => sum + (a - p) ** 2, 0);
  return Math.sqrt(total / pairs.length);
}

export function mae(actual = [], predicted = []) {
  const pairs = alignPairs(actual, predicted);
  if (pairs.length === 0) return 0;
  return pairs.reduce((sum, [a, p]) => sum + Math.abs(a - p), 0) / pairs.length;
}

export default { mape, rmse, mae };
