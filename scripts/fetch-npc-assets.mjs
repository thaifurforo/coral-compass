import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { connectOfficialWiki } from './wiki-chrome-session.mjs'
import {
  BloqueioCloudflareError,
  caminhoAsset,
  chaveArquivo,
  contarStatuses,
  dataIso,
  extensaoPermitida,
  extrairInfoboxPersonagem,
  fechamento,
  indexarImageinfo,
  lerConfiguracao,
  lote,
  marcarBloqueados,
  mensagemBloqueio,
  selecionarIlustracoes,
  tipoImagem,
} from './wiki-capture-utils.mjs'
import {
  RAIZ_INGEST,
  URL_API,
  baixarBytes,
  chamarApi,
  gravarBytes,
  gravarJson,
  lerJsonSeExistir,
  sleep,
} from './wiki-capture-io.mjs'

const paginasPath = join(RAIZ_INGEST, 'wiki-pages.json')
const assetsDir = join(RAIZ_INGEST, 'assets')
const manifestoPath = join(assetsDir, 'manifest.json')
const CAMPOS_RESULTADO = ['status', 'caminho', 'url', 'largura', 'altura', 'mime', 'sha1', 'sha256', 'formato', 'capturadoEm', 'motivo']

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex')
}

function montarEntradas(paginas) {
  const entradas = []
  for (const pagina of Object.values(paginas)) {
    if (pagina.ns !== 0 || pagina.redirect) {
      continue
    }
    const info = extrairInfoboxPersonagem(pagina.wikitext)
    if (!info.encontrado) {
      continue
    }
    const arquivos = selecionarIlustracoes(info.imagens)
    if (arquivos.length === 0) {
      entradas.push({ npc: pagina.title, campo: 'image', origem: 'npc-page', status: 'missing', motivo: 'infobox sem arquivo de imagem' })
      continue
    }
    for (const arquivo of arquivos) {
      const base = { npc: pagina.title, arquivo, chave: chaveArquivo(arquivo), campo: 'image', origem: 'npc-page' }
      if (extensaoPermitida(arquivo)) {
        entradas.push({ ...base, status: 'planned', caminho: caminhoAsset(arquivo) })
      } else {
        entradas.push({ ...base, status: 'skipped', motivo: 'formato fora de png, jpg e webp' })
      }
    }
  }
  return entradas
}

function reaproveitar(entradas, anteriores) {
  const resultados = new Map()
  for (const anterior of anteriores) {
    if (anterior.status !== 'captured' || resultados.has(anterior.chave)) {
      continue
    }
    const arquivo = join(assetsDir, anterior.caminho)
    if (existsSync(arquivo) && sha256(readFileSync(arquivo)) === anterior.sha256) {
      resultados.set(anterior.chave, Object.fromEntries(CAMPOS_RESULTADO.filter((campo) => campo in anterior).map((campo) => [campo, anterior[campo]])))
    }
  }
  for (const entrada of entradas) {
    if (entrada.status === 'planned' && resultados.has(entrada.chave)) {
      Object.assign(entrada, resultados.get(entrada.chave), { reaproveitado: true })
    }
  }
}

function aplicarResultado(entradas, chave, resultado) {
  for (const entrada of entradas) {
    if (entrada.chave === chave && entrada.status === 'planned') {
      Object.assign(entrada, resultado)
    }
  }
}

async function consultarImagens(page, chaves, config) {
  const informacoes = new Map()
  for (const grupo of lote(chaves, config.lote)) {
    const dados = await chamarApi(
      page,
      { action: 'query', prop: 'imageinfo', iiprop: 'url|size|mime|sha1', redirects: 1, titles: grupo.map((chave) => `File:${chave}`).join('|') },
      config.pausaMs,
    )
    for (const [chave, info] of indexarImageinfo(dados.query, grupo)) {
      informacoes.set(chave, info)
    }
  }
  return informacoes
}

async function baixarImagens(page, entradas, chaves, informacoes, config, agora) {
  let feitos = 0
  for (const chave of chaves) {
    const info = informacoes.get(chave)
    let resultado
    if (!info) {
      resultado = { status: 'missing', motivo: 'sem arquivo na resposta da API' }
    } else {
      try {
        const { tipo, bytes } = await baixarBytes(page, info.url, config.pausaMs)
        const formato = tipoImagem(bytes)
        const sha1 = createHash('sha1').update(bytes).digest('hex')
        if (!formato || !/^image\//.test(tipo)) {
          resultado = { status: 'invalid', motivo: 'resposta não é imagem válida', url: info.url }
        } else if (info.sha1 && sha1 !== info.sha1) {
          resultado = { status: 'invalid', motivo: 'sha1 diverge do imageinfo', url: info.url }
        } else {
          const caminho = caminhoAsset(chave)
          gravarBytes(join(assetsDir, caminho), bytes)
          resultado = {
            status: 'captured',
            caminho,
            url: info.url,
            largura: info.width,
            altura: info.height,
            mime: info.mime,
            sha1,
            sha256: sha256(bytes),
            formato,
            capturadoEm: agora,
          }
        }
      } catch (erro) {
        if (erro instanceof BloqueioCloudflareError) {
          throw erro
        }
        resultado = { status: 'error', motivo: erro instanceof Error ? erro.message : String(erro) }
      }
    }
    aplicarResultado(entradas, chave, resultado)
    feitos += 1
    gravarJson(manifestoPath, montarManifesto(entradas, agora))
    console.log(`imagens ${feitos}/${chaves.length}`)
    await sleep(config.pausaMs)
  }
}

function montarManifesto(entradas, agora) {
  const contagem = contarStatuses(entradas)
  return {
    capturedAt: agora,
    source: URL_API,
    fechamento: { ...contagem, fecha: fechamento(contagem).fecha },
    itens: entradas,
  }
}

async function main() {
  const config = lerConfiguracao(process.argv.slice(2))
  const agora = dataIso()
  const paginas = lerJsonSeExistir(paginasPath)
  if (!paginas) {
    throw new Error('Falta .ingest/wiki-pages.json. Rode antes scripts/fetch-wiki-pages.mjs.')
  }

  const entradas = montarEntradas(paginas.pages)
  reaproveitar(entradas, lerJsonSeExistir(manifestoPath)?.itens ?? [])
  const chaves = [...new Set(entradas.filter((entrada) => entrada.status === 'planned').map((entrada) => entrada.chave))]
  console.log(`personagens com imagem: ${new Set(entradas.map((entrada) => entrada.npc)).size}; arquivos a buscar: ${chaves.length}`)

  if (chaves.length > 0) {
    const sessao = await connectOfficialWiki()
    try {
      const informacoes = await consultarImagens(sessao.page, chaves, config)
      await baixarImagens(sessao.page, entradas, chaves, informacoes, config, agora)
    } catch (erro) {
      if (erro instanceof BloqueioCloudflareError) {
        const marcados = marcarBloqueados(entradas, { http: erro.http, pagina: erro.pagina, horario: erro.horario })
        gravarJson(manifestoPath, montarManifesto(marcados, agora))
        console.error(mensagemBloqueio(erro))
        process.exitCode = 2
        return
      }
      throw erro
    } finally {
      await sessao.browser.close()
    }
  }

  const manifesto = montarManifesto(entradas, agora)
  gravarJson(manifestoPath, manifesto)
  console.log(JSON.stringify(manifesto.fechamento))
  console.log('gravado em .ingest/assets/manifest.json')
}

main().catch((erro) => {
  console.error(erro instanceof Error ? erro.message : erro)
  process.exitCode = process.exitCode || 1
})
