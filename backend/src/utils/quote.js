export function quote(cents, percent) {
  const net = cents * (100 - percent) / 100
  return Math.round(net)
}
