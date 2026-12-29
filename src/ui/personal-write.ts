import { createContext, useContext } from 'react'
import type { PersonalStateError } from '../runtime/start-app.ts'
import type { WriteError } from './error-text.ts'

export const PersistenceErrorContext = createContext<((error: PersonalStateError) => void) | null>(null)

export function useReportWriteError() {
  const onPersistenceError = useContext(PersistenceErrorContext)

  return (error: WriteError): { message: string } | null => {
    if ('code' in error) {
      onPersistenceError?.(error)
      return null
    }
    return error
  }
}
