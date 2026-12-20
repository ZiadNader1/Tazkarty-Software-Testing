export function quote(cents, percent) {
  if (!Number.isSafeInteger(cents) || cents < 0 || cents > Number.MAX_SAFE_INTEGER/100 || !Number.isFinite(percent) || percent < 1 || percent > 100) throw new RangeError("Invalid quote")
  const net = cents * (100 - percent) / 100
  return Math.round(net)
}
