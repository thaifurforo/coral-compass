import { describe, expect, test } from 'vitest'
import { quantityAfterStep, quantityFromDraft } from './quantity.ts'

describe('quantityAfterStep', () => {
  test('aumenta de um em um', () => {
    expect(quantityAfterStep(0, 1)).toBe(1)
    expect(quantityAfterStep(4, 1)).toBe(5)
  })

  test('diminui de um em um sem ficar negativo', () => {
    expect(quantityAfterStep(5, -1)).toBe(4)
    expect(quantityAfterStep(0, -1)).toBe(0)
  })
})

describe('quantityFromDraft', () => {
  test('usa o rascunho quando é um inteiro válido', () => {
    expect(quantityFromDraft('3', 1)).toBe(3)
  })

  test('volta à quantidade gravada quando o rascunho é inválido', () => {
    expect(quantityFromDraft('', 2)).toBe(2)
    expect(quantityFromDraft('abc', 2)).toBe(2)
  })
})