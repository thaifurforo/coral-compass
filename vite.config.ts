import { cpSync, createReadStream, existsSync, statSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vitest/config'

const catalogRoot = resolve(fileURLToPath(new URL('.', import.meta.url)), 'catalog')

const mimeByExtension: Record<string, string> = {
  '.json': 'application/json',
  '.png': 'image/png',
}

function serveCatalog(req: IncomingMessage, res: ServerResponse, next: () => void) {
  const requestPath = decodeURIComponent((req.url ?? '/').split('?')[0] ?? '/')
  const filePath = normalize(join(catalogRoot, requestPath))
  if (!filePath.startsWith(catalogRoot + sep) && filePath !== catalogRoot) {
    next()
    return
  }
  if (!existsSync(filePath) || !statSync(filePath).isFile()) {
    next()
    return
  }
  res.setHeader('Content-Type', mimeByExtension[extname(filePath)] ?? 'application/octet-stream')
  createReadStream(filePath).pipe(res)
}

function catalogAssets(): Plugin {
  return {
    name: 'catalog-assets',
    configureServer(server) {
      server.middlewares.use('/catalog', serveCatalog)
    },
    configurePreviewServer(server) {
      server.middlewares.use('/catalog', serveCatalog)
    },
    closeBundle() {
      cpSync(catalogRoot, join(process.cwd(), 'dist', 'catalog'), { recursive: true })
    },
  }
}

export default defineConfig({
  plugins: [react(), catalogAssets()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
