import { PERSONAL_EXPORT_FILE_NAME } from '../config/app.ts'
import type { PersonalExportFile } from '../types/player-state.ts'

export function createPersonalExportFile(contents: string): PersonalExportFile {
  return {
    fileName: PERSONAL_EXPORT_FILE_NAME,
    mimeType: 'application/json',
    contents,
  }
}
