import { expect, test } from 'vitest'
import { copy } from './copy.ts'

test('o subtítulo acompanha o idioma da interface', () => {
  expect(copy['pt-BR'].subtitle).toBe('Consulta de Coral Island')
  expect(copy.en.subtitle).toBe('Coral Island lookup')
})
