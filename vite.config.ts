import { cpSync, createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vitest/config'

const catalogRoot = resolve(fileURLToPath(new URL('.', import.meta.url)), 'catalog')
const pagesBasePath = '/coral-compass/'

function normalizeBase(value: string): string {
  const withLeading = value.startsWith('/') ? value : `/${value}`
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`
}

const mimeByExtension: Record<string, string> = {
  '.json': 'application/json',
  '.png': 'image/png',
}

function resolveBase(): string {
  if (process.env.PAGES_BASE_PATH) {
    return normalizeBase(process.env.PAGES_BASE_PATH)
  }

  if (process.env.GITHUB_PAGES === 'true') {
    return pagesBasePath
  }

  const event = process.env.npm_lifecycle_event
  if (event === 'build' || event === 'preview') {
    return pagesBasePath
  }

  return '/'
}

function catalogMountPath(base: string): string {
  const prefix = base.endsWith('/') ? base : `${base}/`
  return `${prefix}catalog`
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

function catalogAssets(base: string): Plugin {
  const mountPath = catalogMountPath(base)

  return {
    name: 'catalog-assets',
    configureServer(server) {
      server.middlewares.use(mountPath, serveCatalog)
    },
    configurePreviewServer(server) {
      server.middlewares.use(mountPath, serveCatalog)
    },
    closeBundle() {
      const distRoot = join(process.cwd(), 'dist')
      mkdirSync(distRoot, { recursive: true })
      cpSync(catalogRoot, join(distRoot, 'catalog'), { recursive: true })

      const catalog = JSON.parse(readFileSync(join(catalogRoot, 'catalog.json'), 'utf8')) as {
        manifest?: { catalogVersion?: string }
      }
      writeFileSync(
        join(distRoot, 'health.json'),
        `${JSON.stringify(
          {
            status: 'ok',
            app: 'coral-compass',
            catalogVersion: catalog.manifest?.catalogVersion ?? null,
          },
          null,
          2,
        )}\n`,
      )
      writeFileSync(join(distRoot, '.nojekyll'), '')

      const indexPath = join(distRoot, 'index.html')
      if (existsSync(indexPath)) {
        cpSync(indexPath, join(distRoot, '404.html'))
      }
    },
  }
}

const base = resolveBase()

export default defineConfig({
  base,
  plugins: [react(), catalogAssets(base)],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
