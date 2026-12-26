import { PUBLIC_BASE_URL } from '../config/app.ts'

export function publicAssetUrl(fileName: string): string {
  return `${PUBLIC_BASE_URL}${fileName}`
}
