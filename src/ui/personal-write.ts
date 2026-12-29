import type { StartedApp } from '../runtime/start-app.ts'
import type { WriteError } from './error-text.ts'

export function reportWriteError(
  error: WriteError,
  started: StartedApp,
  onStartedChange: (started: StartedApp) => void,
): { message: string } | null {
  if ('code' in error) {
    onStartedChange({ ...started, persistenceError: error })
    return null
  }
  return error
}
