export function quote(cents, percent) { return Math.round(cents * (100 - percent) / 100) }
