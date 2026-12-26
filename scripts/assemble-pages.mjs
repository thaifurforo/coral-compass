import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'

function arg(name, fallback) {
  const index = process.argv.indexOf(name)
  if (index === -1 || !process.argv[index + 1]) {
    return fallback
  }
  return process.argv[index + 1]
}

const productionDir = arg('--production', 'dist')
const previewDir = arg('--preview', '')
const outDir = arg('--out', 'pages-dist')

if (!existsSync(join(productionDir, 'index.html'))) {
  console.error(`A pasta de produção ${productionDir} não tem index.html.`)
  process.exit(1)
}

rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })
cpSync(productionDir, outDir, { recursive: true })

if (previewDir) {
  if (!existsSync(join(previewDir, 'index.html'))) {
    console.error(`A pasta de preview ${previewDir} não tem index.html.`)
    process.exit(1)
  }
  cpSync(previewDir, join(outDir, 'preview'), { recursive: true })
}

console.log(
  previewDir
    ? `Site montado em ${outDir}/ com preview em ${outDir}/preview/.`
    : `Site montado em ${outDir}/ só com produção.`,
)
