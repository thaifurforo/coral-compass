import { join } from 'node:path'
import { connectOfficialWiki } from './wiki-chrome-session.mjs'
import {
  BloqueioCloudflareError,
  NAMESPACES_TEXTO,
  contarStatuses,
  continuacaoDaResposta,
  dataIso,
  fechamento,
  lerConfiguracao,
  lote,
  mensagemBloqueio,
  mesclarPaginasApi,
  parametrosComContinuacao,
  paginaValida,
  retomadaDeNamespace,
  titulosPendentes,
} from './wiki-capture-utils.mjs'
import { RAIZ_INGEST, URL_API, chamarApi, gravarJson, lerJsonSeExistir } from './wiki-capture-io.mjs'

const finalPath = join(RAIZ_INGEST, 'wiki-pages.json')
const parcialPath = join(RAIZ_INGEST, 'wiki-pages.partial.json')

let config
let agora
let estado

function todosOsTitulos() {
  return [...new Set(NAMESPACES_TEXTO.flatMap((ns) => estado.enumeracao[ns]?.titulos ?? []))]
}

async function enumerarTitulos(page) {
  for (const ns of NAMESPACES_TEXTO) {
    const registro = (estado.enumeracao[ns] ??= { concluida: false, continuacao: null, titulos: [] })
    if (registro.concluida) {
      continue
    }
    let continuacao = retomadaDeNamespace(estado.enumeracao, ns).continuacao
    do {
      const dados = await chamarApi(
        page,
        parametrosComContinuacao({ action: 'query', list: 'allpages', apnamespace: ns, aplimit: 500 }, continuacao),
        config.pausaMs,
      )
      for (const item of dados.query?.allpages ?? []) {
        registro.titulos.push(item.title)
      }
      continuacao = continuacaoDaResposta(dados)
      registro.continuacao = continuacao
      registro.concluida = !continuacao
      gravarJson(parcialPath, estado)
    } while (continuacao)
    console.log(`namespace ${ns}: ${registro.titulos.length} títulos listados`)
  }
}

async function buscarLote(page, titulos) {
  const acumulado = {}
  let continuacao = null
  do {
    const dados = await chamarApi(
      page,
      parametrosComContinuacao(
        {
          action: 'query',
          prop: 'info|revisions|categories',
          rvprop: 'content|timestamp|ids',
          rvslots: 'main',
          cllimit: 'max',
          titles: titulos.join('|'),
        },
        continuacao,
      ),
      config.pausaMs,
    )
    mesclarPaginasApi(acumulado, dados.query?.pages ?? [])
    continuacao = continuacaoDaResposta(dados)
  } while (continuacao)
  return acumulado
}

async function capturarTextos(page, titulos) {
  const pendentes = titulosPendentes(titulos, estado.paginas, {
    agora,
    idadeMaximaDias: config.idadeMaximaDias,
    ausentes: estado.ausentes,
  })
  console.log(`texto: ${titulos.length - pendentes.length} válidos, ${pendentes.length} a buscar`)

  let feitos = titulos.length - pendentes.length
  for (const grupo of lote(pendentes, config.lote)) {
    const acumulado = await buscarLote(page, grupo)
    for (const titulo of grupo) {
      const pagina = acumulado[titulo]
      if (pagina && typeof pagina.wikitext === 'string') {
        estado.paginas[titulo] = { ...pagina, capturadoEm: agora }
        delete estado.ausentes[titulo]
      } else {
        delete estado.paginas[titulo]
        estado.ausentes[titulo] = { motivo: 'título sem página na resposta da API', capturadoEm: agora }
      }
    }
    feitos += grupo.length
    gravarJson(parcialPath, estado)
    console.log(`texto ${feitos}/${titulos.length}`)
  }
}

function montarFinal(titulos) {
  const entradas = titulos.map((titulo) => {
    if (paginaValida(estado.paginas[titulo], { agora, idadeMaximaDias: config.idadeMaximaDias })) {
      return { titulo, status: 'captured' }
    }
    if (estado.ausentes[titulo]) {
      return { titulo, status: 'missing' }
    }
    return { titulo, status: 'planned' }
  })
  const conta = fechamento(contarStatuses(entradas))
  if (!conta.fecha) {
    throw new Error(`A captura não fechou: faltam ${conta.diferenca} títulos.`)
  }

  const paginas = {}
  for (const titulo of titulos) {
    if (estado.paginas[titulo]) {
      paginas[titulo] = estado.paginas[titulo]
    }
  }
  const porNamespace = Object.fromEntries(
    NAMESPACES_TEXTO.map((ns) => [ns, Object.values(paginas).filter((pagina) => pagina.ns === ns).length]),
  )
  return {
    capturedAt: agora,
    source: URL_API,
    fechamento: { ...contarStatuses(entradas), fecha: conta.fecha },
    resumo: {
      porNamespace,
      redirecionamentos: Object.values(paginas).filter((pagina) => pagina.redirect).length,
      semTexto: 0,
      ausentes: Object.entries(estado.ausentes).map(([titulo, ausente]) => ({ titulo, motivo: ausente.motivo })),
    },
    pages: paginas,
  }
}

async function main() {
  config = lerConfiguracao(process.argv.slice(2))
  agora = dataIso()
  estado = lerJsonSeExistir(parcialPath) ?? { enumeracao: {}, paginas: {}, ausentes: {}, bloqueio: null }
  estado.bloqueio = null

  const sessao = await connectOfficialWiki()
  try {
    await enumerarTitulos(sessao.page)
    const titulos = todosOsTitulos()
    await capturarTextos(sessao.page, titulos)
    const final = montarFinal(titulos)
    gravarJson(finalPath, final)
    console.log(JSON.stringify({ fechamento: final.fechamento, resumo: final.resumo }, null, 2))
    console.log('gravado em .ingest/wiki-pages.json')
  } catch (erro) {
    if (erro instanceof BloqueioCloudflareError) {
      const restantes = titulosPendentes(todosOsTitulos(), estado.paginas, {
        agora,
        idadeMaximaDias: config.idadeMaximaDias,
        ausentes: estado.ausentes,
      }).length
      estado.bloqueio = { http: erro.http, pagina: erro.pagina, horario: erro.horario, restantes }
      gravarJson(parcialPath, estado)
      console.error(mensagemBloqueio(erro))
      process.exitCode = 2
      return
    }
    gravarJson(parcialPath, estado)
    throw erro
  } finally {
    await sessao.browser.close()
  }
}

main().catch((erro) => {
  console.error(erro instanceof Error ? erro.message : erro)
  process.exitCode = process.exitCode || 1
})
