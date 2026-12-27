export function quantityFromInput(raw: string): unknown {
  const trimmed = raw.trim()
  if (/^(0|[1-9]\d*)$/.test(trimmed)) {
    return Number(trimmed)
  }
  return raw
}
