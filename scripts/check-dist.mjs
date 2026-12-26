import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const distRoot = join(process.cwd(), process.env.DIST_DIR || 'dist')
const required = [
  'index.html',
  '404.html',
  'health.json',
  '.nojekyll',
  join('catalog', 'catalog.json'),
]

function expectedBase() {
  const raw = process.env.PAGES_BASE_PATH || '/coral-compass/'
  const withLeading = raw.startsWith('/') ? raw : `/${raw}`
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`
}

const missing = required.filter((relativePath) => !existsSync(join(distRoot, relativePath)))
if (missing.length > 0) {
  console.error('O build publicado não gerou os arquivos esperados:')
  for (const relativePath of missing) {
    console.error(`- ${process.env.DIST_DIR || 'dist'}/${relativePath.replaceAll('\\', '/')}`)
  }
  process.exit(1)
}

const base = expectedBase()
const indexHtml = readFileSync(join(distRoot, 'index.html'), 'utf8')
if (!indexHtml.includes(base)) {
  console.error(`O index.html publicado precisa usar a base ${base} do GitHub Pages.`)
  process.exit(1)
}

const health = JSON.parse(readFileSync(join(distRoot, 'health.json'), 'utf8'))
if (health.status !== 'ok' || typeof health.catalogVersion !== 'string' || health.catalogVersion.length === 0) {
  console.error('health.json precisa informar status ok e a versão do catálogo.')
  process.exit(1)
}

console.log(`Build publicado com catálogo ${health.catalogVersion} e base ${base}.`)
