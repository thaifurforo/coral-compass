import type { PersonalStorage } from '../types/player-state.ts'

export function createMemoryPersonalStorage(
  initial: Record<string, string> = {},
): PersonalStorage {
  const data = new Map(Object.entries(initial))

  return {
    getItem(key: string) {
      return data.get(key) ?? null
    },
    setItem(key: string, value: string) {
      data.set(key, value)
    },
  }
}

export function createQuotaExceededStorage(): PersonalStorage {
  return {
    getItem() {
      return null
    },
    setItem() {
      const error = new Error('QuotaExceededError')
      error.name = 'QuotaExceededError'
      throw error
    },
  }
}
