import { join } from 'node:path'
import {
  BloqueioCloudflareError,
  NAMESPACES_TEXTO,
  contarStatuses,
  continuacaoDaResposta,
  dadosDePaginaValidos,
  fechamento,
  lote,
  mesclarPaginasApi,
  namespacesIncompletos,
  parametrosComContinuacao,
  paginaValida,
  podarCache,
  registrarBloqueio,
  resumoSemTexto,
  retomadaDeNamespace,
  titulosDaEnumeracao,
  titulosPendentes,
} from './wiki-capture-utils.mjs'
import { URL_API, gravarJson, lerJsonSeExistir } from './wiki-capture-io.mjs'

export const ARQUIVO_PARCIAL = 'wiki-pages.partial.json'
export const ARQUIVO_FINAL = 'wiki-pages.json'

export async function executarCapturaTexto({ raiz, page, chamar, config, agora, log = () => {} }) {
  const parcialPath = join(raiz, ARQUIVO_PARCIAL)
  const finalPath = join(raiz, ARQUIVO_FINAL)
  const estado = lerJsonSeExistir(parcialPath) ?? { enumeracao: null, paginas: {}, ausentes: {}, bloqueio: null }
  if (!estado.enumeracao || estado.enumeracao.concluida) {
    estado.enumeracao = { concluida: false, namespaces: {} }
  }
  estado.bloqueio = null
  const salvar = () => gravarJson(parcialPath, estado)

  try {
    await enumerar({ estado, page, chamar, config, salvar, log })
    const titulos = titulosDaEnumeracao(estado.enumeracao)
    if (titulos.length === 0) {
      throw new Error('Resposta inválida da API da wiki: a enumeração não trouxe nenhum título.')
    }
    await capturarTextos({ estado, page, chamar, config, agora, titulos, salvar, log })
    const removidas = podarCache(estado, titulos)
    if (removidas.length > 0) {
      log(`${removidas.length} página(s) sumiram da enumeração e saem do cache: ${removidas.join(', ')}`)
    }
    salvar()
    const final = montarFinal({ estado, titulos, agora, idadeMaximaDias: config.idadeMaximaDias })
    gravarJson(finalPath, final)
    return { final, removidas }
  } catch (erro) {
    if (erro instanceof BloqueioCloudflareError) {
      const titulos = titulosDaEnumeracao(estado.enumeracao)
      const pendentes = titulosPendentes(titulos, estado.paginas, { agora, idadeMaximaDias: config.idadeMaximaDias, ausentes: estado.ausentes })
      estado.bloqueio = registrarBloqueio({
        http: erro.http,
        pagina: erro.pagina,
        horario: erro.horario,
        pendentes,
        namespacesIncompletos: namespacesIncompletos(estado.enumeracao),
      })
      salvar()
    }
    throw erro
  }
}

async function enumerar({ estado, page, chamar, config, salvar, log }) {
  for (const ns of NAMESPACES_TEXTO) {
    const registro = (estado.enumeracao.namespaces[ns] ??= { concluido: false, continuacao: null, titulos: [] })
    if (registro.concluido) {
      continue
    }
    let continuacao = retomadaDeNamespace(estado.enumeracao.namespaces, ns).continuacao
    do {
      const dados = await chamar(
        page,
        parametrosComContinuacao({ action: 'query', list: 'allpages', apnamespace: ns, aplimit: 500 }, continuacao),
        config.pausaMs,
      )
      for (const item of dados.query.allpages) {
        registro.titulos.push(item.title)
      }
      continuacao = continuacaoDaResposta(dados)
      registro.continuacao = continuacao
      registro.concluido = !continuacao
      salvar()
    } while (continuacao)
    log(`namespace ${ns}: ${registro.titulos.length} títulos listados`)
  }
  estado.enumeracao.concluida = true
  salvar()
}

async function buscarLote({ page, chamar, config, titulos }) {
  const acumulado = Object.create(null)
  const ausentes = new Set()
  let continuacao = null
  do {
    const dados = await chamar(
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
    for (const pagina of dados.query.pages) {
      if (pagina.missing === true) {
        ausentes.add(pagina.title)
      }
    }
    mesclarPaginasApi(acumulado, dados.query.pages)
    continuacao = continuacaoDaResposta(dados)
  } while (continuacao)
  for (const titulo of titulos) {
    const pagina = acumulado[titulo]
    if (pagina ? !dadosDePaginaValidos(pagina) : !ausentes.has(titulo)) {
      throw new Error(`Resposta inválida da API da wiki: página ou revisão incompleta para "${titulo}".`)
    }
  }
  return acumulado
}

async function capturarTextos({ estado, page, chamar, config, agora, titulos, salvar, log }) {
  const pendentes = titulosPendentes(titulos, estado.paginas, {
    agora,
    idadeMaximaDias: config.idadeMaximaDias,
    ausentes: estado.ausentes,
  })
  log(`texto: ${titulos.length - pendentes.length} válidos, ${pendentes.length} a buscar`)

  let feitos = titulos.length - pendentes.length
  for (const grupo of lote(pendentes, config.lote)) {
    const acumulado = await buscarLote({ page, chamar, config, titulos: grupo })
    for (const titulo of grupo) {
      const pagina = acumulado[titulo]
      if (pagina) {
        estado.paginas[titulo] = { ...pagina, capturadoEm: agora }
        delete estado.ausentes[titulo]
      } else {
        delete estado.paginas[titulo]
        estado.ausentes[titulo] = { motivo: 'página marcada como ausente na resposta da API', capturadoEm: agora }
      }
    }
    feitos += grupo.length
    salvar()
    log(`texto ${feitos}/${titulos.length}`)
  }
}

function montarFinal({ estado, titulos, agora, idadeMaximaDias }) {
  const entradas = titulos.map((titulo) => {
    if (paginaValida(estado.paginas[titulo], { agora, idadeMaximaDias })) {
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
      semTexto: resumoSemTexto(paginas),
      ausentes: titulos
        .filter((titulo) => estado.ausentes[titulo])
        .map((titulo) => ({ titulo, motivo: estado.ausentes[titulo].motivo })),
    },
    pages: paginas,
  }
}
