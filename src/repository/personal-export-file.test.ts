import { expect, test } from 'vitest'
import { PERSONAL_EXPORT_FILE_NAME } from '../config/app.ts'
import { createPersonalExportFile } from './personal-export-file.ts'

test('o arquivo de exportação usa o nome configurado e só o JSON pessoal', () => {
  const file = createPersonalExportFile('{"schemaVersion":1,"language":"pt-BR"}')

  expect(file.fileName).toBe(PERSONAL_EXPORT_FILE_NAME)
  expect(file.contents).toBe('{"schemaVersion":1,"language":"pt-BR"}')
  expect(file.mimeType).toBe('application/json')
})
