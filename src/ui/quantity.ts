export function quantityFromInput(raw: string): unknown {
  const trimmed = raw.trim()
  if (/^(0|[1-9]\d*)$/.test(trimmed)) {
    return Number(trimmed)
  }
  return raw
}

export function quantityFromDraft(draft: string | null, quantity: number): number {
  if (draft === null) {
    return quantity
  }
  const parsed = quantityFromInput(draft)
  return typeof parsed === 'number' ? parsed : quantity
}

export function quantityAfterStep(current: number, step: -1 | 1): number {
  return Math.max(0, current + step)
}
