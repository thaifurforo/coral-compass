import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { BloqueioCloudflareError } from './wiki-capture-utils.mjs'
import { chamarApi } from './wiki-capture-io.mjs'
import { ARQUIVO_FINAL, ARQUIVO_PARCIAL, executarCapturaTexto } from './wiki-capture-texto.mjs'

const AGORA = '2026-12-28'
const HORA = '2026-12-28T10:00:00.000Z'
const CONFIG = { lote: 2, pausaMs: 0, idadeMaximaDias: 30 }

async function comDiretorio(fn) {
  const raiz = mkdtempSync(join(tmpdir(), 'wiki-texto-'))
  try {
    await fn(raiz)
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
}

function pagina(ns, title, wikitext = `Texto de ${title}`, extras = {}) {
  return { ns, title, wikitext, ...extras }
}

function criarWiki(paginas) {
  const mapa = new Map(paginas.map((item) => [item.title, item]))
  const registro = { chamadas: [], titulosBuscados: [], bloquearNaChamada: null }
  let contador = 0

  function listar({ apnamespace, apcontinue }) {
    const titulos = [...mapa.values()]
      .filter((item) => item.ns === apnamespace && item.listada !== false)
      .map((item) => item.title)
      .sort()
    const inicio = apcontinue ? titulos.indexOf(apcontinue) : 0
    const fim = inicio + 2
    const proximo = titulos[fim]
    return {
      query: { allpages: titulos.slice(inicio, fim).map((title) => ({ title })) },
      ...(proximo ? { continue: { apcontinue: proximo, continue: '-||' } } : {}),
    }
  }

  function paginaDaApi(titulo) {
    const item = mapa.get(titulo)
    if (!item || item.ausenteNaApi) {
      return { ns: item?.ns ?? 0, title: titulo, missing: true }
    }
    return {
      ns: item.ns,
      title: item.title,
      pageid: 1,
      revisions: [{ revid: 1, timestamp: '2026-12-01T00:00:00Z', slots: { main: { content: item.wikitext } } }],
      categories: [],
    }
  }

  async function chamar(_page, parametros) {
    contador += 1
    registro.chamadas.push(parametros)
    if (contador === registro.bloquearNaChamada) {
      throw new BloqueioCloudflareError({ http: 403, pagina: 'lote de páginas', horario: HORA })
    }
    if (parametros.list === 'allpages') {
      return listar(parametros)
    }
    const titulos = parametros.titles.split('|')
    registro.titulosBuscados.push(...titulos)
    return { query: { pages: titulos.map(paginaDaApi) } }
  }

  return { mapa, registro, chamar }
}

function lerFinal(raiz) {
  return JSON.parse(readFileSync(join(raiz, ARQUIVO_FINAL), 'utf8'))
}

function lerParcial(raiz) {
  return JSON.parse(readFileSync(join(raiz, ARQUIVO_PARCIAL), 'utf8'))
}

function temporarios(raiz) {
  return readdirSync(raiz).filter((nome) => nome.endsWith('.tmp'))
}

test('enumeração incompleta com HTTP 200 mantém o cursor, o cache e a última captura válida', () =>
  comDiretorio(async (raiz) => {
    const wiki = criarWiki(['A', 'B', 'C'].map((titulo) => pagina(0, titulo)))
    await executarCapturaTexto({ raiz, page: null, chamar: wiki.chamar, config: CONFIG, agora: AGORA })
    const final = lerFinal(raiz)
    const page = {
      async evaluate(_ler, url) {
        const parametros = new URLSearchParams(url.split('?')[1])
        return {
          status: 200,
          texto: parametros.has('apcontinue')
            ? '{}'
            : '{"query":{"allpages":[{"title":"A"}]},"continue":{"apcontinue":"B","continue":"-||"}}',
        }
      },
    }
    await assert.rejects(
      executarCapturaTexto({ raiz, page, chamar: chamarApi, config: CONFIG, agora: AGORA }),
      /Resposta inválida da API da wiki/,
    )
    assert.deepEqual(lerParcial(raiz).enumeracao.namespaces[0], {
      concluido: false, continuacao: { apcontinue: 'B', continue: '-||' }, titulos: ['A'],
    })
    assert.deepEqual(Object.keys(lerParcial(raiz).paginas), ['A', 'B', 'C'])
    assert.deepEqual(lerFinal(raiz), final)
  }))

test('lote sem revisão não marca ausência nem apaga a última versão da página', () =>
  comDiretorio(async (raiz) => {
    const wiki = criarWiki([pagina(0, 'A'), pagina(0, 'B')])
    await executarCapturaTexto({ raiz, page: null, chamar: wiki.chamar, config: CONFIG, agora: AGORA })
    const final = lerFinal(raiz)
    wiki.mapa.delete('B')
    const chamar = (page, parametros) => parametros.list
      ? wiki.chamar(page, parametros)
      : { query: { pages: [{ ns: 0, title: 'A', pageid: 1 }] } }
    await assert.rejects(
      executarCapturaTexto({ raiz, page: null, chamar, config: { ...CONFIG, idadeMaximaDias: 0 }, agora: '2026-12-29' }),
      /Resposta inválida da API da wiki/,
    )
    assert.deepEqual(lerParcial(raiz).ausentes, {})
    assert.deepEqual(lerParcial(raiz).paginas, final.pages)
    assert.deepEqual(lerFinal(raiz), final)
  }))

for (const [campo, valor] of [
  ['pageid', 0],
  ['revid', undefined],
  ['timestamp', 'inválido'],
  ['timestamp', '7'],
  ['timestamp', '2026-02-30T00:00:00Z'],
]) {
  test(`lote com ${campo} inválido (${valor}) preserva o cache e a captura final`, () =>
    comDiretorio(async (raiz) => {
      const wiki = criarWiki([pagina(0, 'A')])
      await executarCapturaTexto({ raiz, page: null, chamar: wiki.chamar, config: CONFIG, agora: AGORA })
      const final = lerFinal(raiz)
      async function chamar(page, parametros) {
        const resposta = await wiki.chamar(page, parametros)
        if (parametros.prop) {
          const [pagina] = resposta.query.pages
          const alvo = campo === 'pageid' ? pagina : pagina.revisions[0]
          alvo[campo] = valor
        }
        return resposta
      }
      await assert.rejects(
        executarCapturaTexto({ raiz, page: null, chamar, config: { ...CONFIG, idadeMaximaDias: 0 }, agora: '2026-12-29' }),
        /Resposta inválida da API da wiki/,
      )
      assert.deepEqual(lerParcial(raiz).paginas, final.pages)
      assert.deepEqual(lerParcial(raiz).ausentes, {})
      assert.deepEqual(lerFinal(raiz), final)
    }))
}

test('valida a revisão depois de juntar as continuações do lote', () =>
  comDiretorio(async (raiz) => {
    const wiki = criarWiki([pagina(0, 'A')])
    async function chamar(page, parametros) {
      const resposta = await wiki.chamar(page, parametros)
      if (parametros.prop && !parametros.clcontinue) {
        const [pagina] = resposta.query.pages
        delete pagina.revisions
        pagina.categories = [{ title: 'Category:A' }]
        resposta.continue = { clcontinue: '1|Category:B', continue: '||' }
      }
      return resposta
    }
    const { final } = await executarCapturaTexto({ raiz, page: null, chamar, config: CONFIG, agora: AGORA })
    assert.equal(final.pages.A.pageid, 1)
    assert.equal(final.pages.A.revid, 1)
    assert.equal(final.pages.A.timestamp, '2026-12-01T00:00:00Z')
    assert.deepEqual(final.pages.A.categories, ['Category:A'])
  }))

test('execução completa fecha, grava o final em disco e não deixa temporário', () =>
  comDiretorio(async (raiz) => {
    const wiki = criarWiki([
      pagina(0, 'Alice'),
      pagina(0, 'Game Map', ''),
      pagina(0, 'Salmet', ''),
      pagina(10, 'Template:Caught by category table', ''),
      pagina(14, 'Category:Locations', ''),
      pagina(828, 'Module:Calendar crops/doc', ''),
    ])
    const { final } = await executarCapturaTexto({ raiz, page: null, chamar: wiki.chamar, config: CONFIG, agora: AGORA })

    assert.deepEqual(final.fechamento, { planejados: 6, capturados: 6, ausentes: 0, bloqueados: 0, ignorados: 0, pendentes: 0, fecha: true })
    assert.deepEqual(final.resumo.semTexto, {
      quantidade: 5,
      titulos: ['Category:Locations', 'Game Map', 'Module:Calendar crops/doc', 'Salmet', 'Template:Caught by category table'],
    })
    assert.equal(final.pages['Game Map'].wikitext, '')
    assert.deepEqual(lerFinal(raiz), final)
    assert.deepEqual(temporarios(raiz), [])
  }))

test('nova execução refaz a enumeração: página nova entra, removida sai e cache válido não é buscado de novo', () =>
  comDiretorio(async (raiz) => {
    const wiki = criarWiki([pagina(0, 'A'), pagina(0, 'B'), pagina(0, 'C')])
    await executarCapturaTexto({ raiz, page: null, chamar: wiki.chamar, config: CONFIG, agora: AGORA })

    wiki.mapa.delete('B')
    wiki.mapa.set('D', pagina(0, 'D'))
    const inicio = wiki.registro.chamadas.length
    wiki.registro.titulosBuscados.length = 0
    const { final, removidas } = await executarCapturaTexto({ raiz, page: null, chamar: wiki.chamar, config: CONFIG, agora: AGORA })

    const enumeracaoDaSegunda = wiki.registro.chamadas.slice(inicio).filter((parametros) => parametros.list === 'allpages')
    assert.ok(enumeracaoDaSegunda.some((parametros) => parametros.apnamespace === 0), 'enumera o namespace 0 de novo')
    assert.deepEqual(Object.keys(final.pages).sort(), ['A', 'C', 'D'])
    assert.deepEqual(removidas, ['B'])
    assert.deepEqual(wiki.registro.titulosBuscados, ['D'])
    assert.equal(lerParcial(raiz).paginas.B, undefined)
    assert.equal(final.fechamento.fecha, true)
  }))

test('403 na enumeração grava o cursor, os títulos já listados como blocked e os namespaces incompletos; a nova execução retoma sem repetir o concluído', () =>
  comDiretorio(async (raiz) => {
    const wiki = criarWiki([pagina(0, 'A'), pagina(0, 'B'), pagina(0, 'C'), pagina(10, 'D'), pagina(14, 'E')])
    wiki.registro.bloquearNaChamada = 3
    await assert.rejects(executarCapturaTexto({ raiz, page: null, chamar: wiki.chamar, config: CONFIG, agora: AGORA }), BloqueioCloudflareError)

    const parcial = lerParcial(raiz)
    assert.equal(parcial.enumeracao.namespaces[0].concluido, true)
    assert.equal(parcial.bloqueio.http, 403)
    assert.deepEqual(parcial.bloqueio.titulos, [
      { titulo: 'A', status: 'blocked' },
      { titulo: 'B', status: 'blocked' },
      { titulo: 'C', status: 'blocked' },
    ])
    assert.deepEqual(parcial.bloqueio.namespacesIncompletos, [10, 14, 828])
    assert.equal(existsSync(join(raiz, ARQUIVO_FINAL)), false)

    wiki.registro.bloquearNaChamada = null
    const inicio = wiki.registro.chamadas.length
    const { final } = await executarCapturaTexto({ raiz, page: null, chamar: wiki.chamar, config: CONFIG, agora: AGORA })

    const pedidos = wiki.registro.chamadas.slice(inicio).filter((parametros) => parametros.list === 'allpages')
    assert.equal(pedidos.some((parametros) => parametros.apnamespace === 0), false, 'namespace 0 concluído não é listado de novo')
    assert.equal(final.fechamento.fecha, true)
    assert.equal(final.fechamento.planejados, 5)
    assert.equal(lerParcial(raiz).bloqueio, null)
  }))

test('403 no texto marca os títulos pendentes como blocked e preserva o que já foi capturado', () =>
  comDiretorio(async (raiz) => {
    const wiki = criarWiki(['A', 'B', 'C', 'D', 'E', 'F'].map((titulo) => pagina(0, titulo)))
    wiki.registro.bloquearNaChamada = 8
    await assert.rejects(executarCapturaTexto({ raiz, page: null, chamar: wiki.chamar, config: CONFIG, agora: AGORA }), BloqueioCloudflareError)

    const parcial = lerParcial(raiz)
    assert.deepEqual(parcial.bloqueio.titulos, [
      { titulo: 'C', status: 'blocked' },
      { titulo: 'D', status: 'blocked' },
      { titulo: 'E', status: 'blocked' },
      { titulo: 'F', status: 'blocked' },
    ])
    assert.deepEqual(parcial.bloqueio.namespacesIncompletos, [])
    assert.deepEqual(Object.keys(parcial.paginas).sort(), ['A', 'B'])
    assert.deepEqual(temporarios(raiz), [])

    wiki.registro.bloquearNaChamada = null
    wiki.registro.titulosBuscados.length = 0
    const { final } = await executarCapturaTexto({ raiz, page: null, chamar: wiki.chamar, config: CONFIG, agora: AGORA })

    assert.deepEqual(wiki.registro.titulosBuscados.sort(), ['C', 'D', 'E', 'F'])
    assert.equal(final.fechamento.fecha, true)
    assert.equal(final.fechamento.capturados, 6)
  }))

test('fechamento conta título sem página na API como ausente e continua fechando', () =>
  comDiretorio(async (raiz) => {
    const wiki = criarWiki([pagina(0, 'Alice'), pagina(0, 'Bruno'), pagina(0, 'Fantasma', '', { ausenteNaApi: true }), pagina(10, 'Template:X')])
    const { final } = await executarCapturaTexto({ raiz, page: null, chamar: wiki.chamar, config: CONFIG, agora: AGORA })

    assert.deepEqual(final.fechamento, { planejados: 4, capturados: 3, ausentes: 1, bloqueados: 0, ignorados: 0, pendentes: 0, fecha: true })
    assert.deepEqual(final.resumo.ausentes.map((item) => item.titulo), ['Fantasma'])
    assert.equal(final.pages.Fantasma, undefined)
  }))

test('gravação atômica: parcial legível e sem temporário depois de 403', () =>
  comDiretorio(async (raiz) => {
    const wiki = criarWiki(['A', 'B', 'C'].map((titulo) => pagina(0, titulo)))
    wiki.registro.bloquearNaChamada = 7
    await assert.rejects(executarCapturaTexto({ raiz, page: null, chamar: wiki.chamar, config: CONFIG, agora: AGORA }), BloqueioCloudflareError)

    assert.equal(existsSync(join(raiz, ARQUIVO_FINAL)), false)
    assert.doesNotThrow(() => lerParcial(raiz))
    assert.deepEqual(Object.keys(lerParcial(raiz).paginas).sort(), ['A', 'B'])
    assert.deepEqual(temporarios(raiz), [])
  }))
