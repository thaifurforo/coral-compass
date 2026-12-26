import { expect, test } from 'vitest'
import { copy } from './copy.ts'

test('o subtítulo acompanha o idioma da interface', () => {
  expect(copy['pt-BR'].subtitle).toBe('Consulta de Coral Island')
  expect(copy.en.subtitle).toBe('Coral Island lookup')
})

test('arquivo inválido usa a mensagem de estado mantido', () => {
  expect(copy['pt-BR'].invalidImport).toBe('Arquivo inválido. O estado atual foi mantido.')
  expect(copy['pt-BR'].downloadCopy).toBe('Baixar cópia')
  expect(copy['pt-BR'].clearState).toBe('Limpar estado')
})
