export function quote(cents, percent) {
  const validAmount = Number.isSafeInteger(cents) && cents >= 0 && cents <= Number.MAX_SAFE_INTEGER / 100
  const validRate = Number.isFinite(percent) && percent >= 1 && percent <= 100
  if (!validAmount || !validRate) throw new RangeError("Invalid quote")
  const net = cents * (100 - percent) / 100
  return Math.round(net)
}
