import assert from 'node:assert/strict'
import test from 'node:test'
import {
  BloqueioCloudflareError,
  NAMESPACES_TEXTO,
  campoInformado,
  caminhoAsset,
  chaveArquivo,
  contarStatuses,
  continuacaoDaResposta,
  descreverRequisicao,
  dentroDaIdade,
  esperaAntesDaTentativa,
  extrairArquivos,
  extrairInfoboxPersonagem,
  fechamento,
  indexarImageinfo,
  lerConfiguracao,
  lerRespostaJson,
  lote,
  marcarBloqueados,
  mensagemBloqueio,
  mesclarPaginasApi,
  namespacesIncompletos,
  paginaValida,
  parametrosComContinuacao,
  podarCache,
  reagirResposta,
  registrarBloqueio,
  resumoSemTexto,
  retomadaDeNamespace,
  selecionarIlustracoes,
  tipoImagem,
  titulosDaEnumeracao,
  titulosPendentes,
} from './wiki-capture-utils.mjs'

const AGORA = '2026-12-28'

test('junta a continuação da API e mantém a categoria vinda de outra resposta', () => {
  const primeira = {
    query: { pages: [{ ns: 0, title: 'Alice', pageid: 1, revisions: [{ slots: { main: { content: 'texto' } }, revid: 9, timestamp: 't1' }], categories: [{ title: 'Category:A' }] }] },
    continue: { clcontinue: '1|Alice|B', continue: '||' },
  }
  const segunda = {
    query: { pages: [{ ns: 0, title: 'Alice', pageid: 1, categories: [{ title: 'Category:B' }, { title: 'Category:A' }] }] },
  }
  const acumulado = mesclarPaginasApi({}, primeira.query.pages)
  const continuacao = continuacaoDaResposta(primeira)
  assert.deepEqual(parametrosComContinuacao({ titles: 'Alice' }, continuacao), { titles: 'Alice', clcontinue: '1|Alice|B', continue: '||' })
  mesclarPaginasApi(acumulado, segunda.query.pages)
  assert.deepEqual(acumulado.Alice.categories, ['Category:A', 'Category:B'])
  assert.equal(acumulado.Alice.wikitext, 'texto')
  assert.equal(continuacaoDaResposta(segunda), null)
})

test('página sem revisão ou marcada como ausente não entra no acumulado', () => {
  const acumulado = mesclarPaginasApi({}, [{ ns: 0, title: 'Sumiu', missing: true }])
  assert.deepEqual(acumulado, {})
})

test('retoma o namespace do cursor salvo e pula o que já está concluído', () => {
  const enumeracao = { 0: { concluido: false, continuacao: { apcontinue: 'Wheat' }, titulos: [] }, 10: { concluido: true, continuacao: null, titulos: [] } }
  assert.deepEqual(retomadaDeNamespace(enumeracao, 0), { concluido: false, continuacao: { apcontinue: 'Wheat' } })
  assert.deepEqual(retomadaDeNamespace(enumeracao, 10), { concluido: true, continuacao: null })
  assert.deepEqual(retomadaDeNamespace(enumeracao, 14), { concluido: false, continuacao: null })
})

test('não refaz página válida e busca só falta, falha ou página velha', () => {
  const revisao = { pageid: 1, revid: 9, timestamp: '2026-12-01T00:00:00Z' }
  const paginas = {
    Valida: { ...revisao, ns: 0, title: 'Valida', wikitext: 'x', categories: [], capturadoEm: AGORA },
    Velha: { ...revisao, ns: 0, title: 'Velha', wikitext: 'x', categories: [], capturadoEm: '2026-10-01' },
    SemRevisao: { ns: 0, title: 'SemRevisao', wikitext: 'x', categories: [], capturadoEm: AGORA },
    Quebrada: { ns: 0, title: 'Quebrada', categories: [], capturadoEm: AGORA },
  }
  const pendentes = titulosPendentes(['Valida', 'Velha', 'SemRevisao', 'Quebrada', 'Nova'], paginas, { agora: AGORA, idadeMaximaDias: 30, ausentes: {} })
  assert.deepEqual(pendentes, ['Velha', 'SemRevisao', 'Quebrada', 'Nova'])
})

test('página ausente recente não é buscada de novo; ausente antiga volta à fila', () => {
  const ausentes = { Sumiu: { capturadoEm: AGORA }, Antiga: { capturadoEm: '2026-01-01' } }
  assert.deepEqual(titulosPendentes(['Sumiu', 'Antiga'], {}, { agora: AGORA, idadeMaximaDias: 30, ausentes }), ['Antiga'])
})

test('mudar a data não apaga cache válido dentro da idade máxima', () => {
  assert.equal(dentroDaIdade('2026-12-20', { agora: '2026-12-28', idadeMaximaDias: 30 }), true)
  assert.equal(dentroDaIdade('2026-11-01', { agora: '2026-12-28', idadeMaximaDias: 30 }), false)
  assert.equal(paginaValida({ ns: 0, wikitext: 'x', categories: [] }, { agora: AGORA, idadeMaximaDias: 30 }), false)
})

test('extrai aniversário vazio como ausente e dateable como informado', () => {
  const info = extrairInfoboxPersonagem(`{{Infobox character
|image         = <gallery>
Alice portrait.png|Portrait
Alice full portrait.png|Full portrait
Alice icon.png|Icon
</gallery>
|birthday      = [[Summer]] 24
|dateable      = Yes
|friendship    = Yes
}}`)
  assert.equal(info.encontrado, true)
  assert.deepEqual(info.campos.birthday, { valor: 'Summer 24', status: 'informed' })
  assert.deepEqual(info.campos.dateable, { valor: 'Yes', status: 'informed' })
  assert.deepEqual(info.imagens, ['Alice portrait.png', 'Alice full portrait.png', 'Alice icon.png'])
})

test('aniversário em branco e campo ausente ficam como missing', () => {
  const info = extrairInfoboxPersonagem('{{Infobox character\n|birthday      = \n|name = Jack\n}}')
  assert.deepEqual(info.campos.birthday, { valor: null, status: 'missing' })
  assert.deepEqual(info.campos.dateable, { valor: null, status: 'missing' })
  assert.deepEqual(campoInformado('  '), { valor: null, status: 'missing' })
})

test('infobox só dentro de comentário não conta como personagem', () => {
  const info = extrairInfoboxPersonagem('Texto\n<!-- {{Infobox character\n|image = Denali portrait.png\n}} -->\n')
  assert.deepEqual(info, { encontrado: false, campos: {}, imagens: [] })
})

test('extrai arquivos de imagem e ignora o resto da galeria', () => {
  assert.deepEqual(extrairArquivos('<gallery>\nDenali_portrait.png|Portrait\nDenali icon.png|Icon\n</gallery>'), ['Denali_portrait.png', 'Denali icon.png'])
  assert.deepEqual(extrairArquivos(''), [])
})

test('seleciona ilustração: único arquivo ou os nomes de retrato e ícone', () => {
  assert.deepEqual(selecionarIlustracoes(['Lele.png']), ['Lele.png'])
  assert.deepEqual(selecionarIlustracoes(['A portrait.png', 'A full portrait.png', 'A banner.png', 'A icon.png']), ['A portrait.png', 'A full portrait.png', 'A icon.png'])
})

test('nome de arquivo do asset é o mesmo com espaço e com sublinhado', () => {
  assert.equal(chaveArquivo('Denali_portrait.png'), chaveArquivo('Denali portrait.png'))
  assert.equal(chaveArquivo('File:denali portrait.png'), 'Denali portrait.png')
  assert.equal(caminhoAsset('Princess Miranjani portrait.png'), 'npc/princess-miranjani-portrait.png')
  assert.equal(caminhoAsset('Denali_portrait.png'), 'npc/denali-portrait.png')
})

test('colisão de espaço e sublinhado não perde o arquivo na resposta da API', () => {
  const query = {
    normalized: [{ from: 'File:Denali_portrait.png', to: 'File:Denali portrait.png' }],
    pages: [{ title: 'File:Denali portrait.png', imageinfo: [{ url: 'https://x/a.png', sha1: 'abc', width: 512, height: 512, mime: 'image/png' }] }],
  }
  const resultado = indexarImageinfo(query, ['Denali portrait.png', 'Denali_portrait.png'])
  assert.equal(resultado.get('Denali portrait.png').url, 'https://x/a.png')
  assert.equal(resultado.get('Denali portrait.png').arquivoResolvido, 'Denali portrait.png')
})

test('arquivo que a API não devolve vira nulo, e redirecionamento é resolvido', () => {
  const query = {
    redirects: [{ from: 'File:Antigo.png', to: 'File:Novo.png' }],
    pages: [
      { title: 'File:Novo.png', imageinfo: [{ url: 'https://x/n.png' }] },
      { title: 'File:Lele icon.png', missing: true },
    ],
  }
  const resultado = indexarImageinfo(query, ['Antigo.png', 'Lele icon.png'])
  assert.equal(resultado.get('Antigo.png').arquivoResolvido, 'Novo.png')
  assert.equal(resultado.get('Lele icon.png'), null)
})

test('reconhece PNG, JPEG e WEBP e recusa o resto', () => {
  assert.equal(tipoImagem(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])), 'png')
  assert.equal(tipoImagem(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), 'jpeg')
  assert.equal(tipoImagem(Buffer.from('RIFF0000WEBPVP8 ', 'ascii')), 'webp')
  assert.equal(tipoImagem(Buffer.from('<html>Just a moment</html>')), null)
})

test('a contagem fecha quando planejados = capturados + ausentes + bloqueados + ignorados', () => {
  const entradas = [
    { status: 'captured' },
    { status: 'captured' },
    { status: 'missing' },
    { status: 'invalid' },
    { status: 'blocked' },
    { status: 'skipped' },
  ]
  const contagem = contarStatuses(entradas)
  assert.deepEqual(contagem, { planejados: 6, capturados: 2, ausentes: 2, bloqueados: 1, ignorados: 1, pendentes: 0 })
  assert.deepEqual(fechamento(contagem), { fecha: true, diferenca: 0 })
})

test('falta de fechamento aparece como diferença, por exemplo alvo sem status', () => {
  const contagem = contarStatuses([{ status: 'captured' }, { status: 'planned' }])
  assert.equal(contagem.pendentes, 1)
  assert.deepEqual(fechamento(contagem), { fecha: false, diferenca: 1 })
})

test('HTTP 403 vira bloqueio sem retentativa; 429 e 5xx são transitórios; 404 é erro', () => {
  assert.equal(reagirResposta(200), 'ok')
  assert.equal(reagirResposta(403), 'bloqueio')
  assert.equal(reagirResposta(429), 'transitorio')
  assert.equal(reagirResposta(503), 'transitorio')
  assert.equal(reagirResposta(404), 'erro')
})

test('bloqueio marca só o que ainda estava planejado, com HTTP, página e horário', () => {
  const entradas = [
    { id: 1, status: 'captured' },
    { id: 2, status: 'planned' },
    { id: 3, status: 'planned' },
  ]
  const marcados = marcarBloqueados(entradas, { http: 403, pagina: 'lote de páginas', horario: '2026-12-28T10:00:00.000Z' })
  assert.equal(marcados[0].status, 'captured')
  assert.deepEqual(marcados[1], { id: 2, status: 'blocked', http: 403, pagina: 'lote de páginas', horario: '2026-12-28T10:00:00.000Z', motivo: 'HTTP 403 do Cloudflare' })
  assert.equal(marcados[2].status, 'blocked')
})

test('mensagem de bloqueio em português pede verificação no Chrome e não tenta de novo', () => {
  const texto = mensagemBloqueio({ pagina: 'lote de páginas', horario: '2026-12-28T10:00:00.000Z' })
  assert.match(texto, /HTTP 403/)
  assert.match(texto, /Chrome/)
  assert.match(texto, /Não há nova tentativa automática/)
  assert.doesNotMatch(texto, /cookie|token|C:\\|\/Users\//i)
})

test('erro de bloqueio carrega HTTP, página e horário', () => {
  const erro = new BloqueioCloudflareError({ pagina: 'listagem', horario: 'h' })
  assert.equal(erro.name, 'BloqueioCloudflareError')
  assert.equal(erro.http, 403)
  assert.equal(erro.pagina, 'listagem')
  assert.equal(erro.horario, 'h')
})

test('lê configuração de lote, pausa e idade com padrões 40, 700 ms e 30 dias', () => {
  assert.deepEqual(lerConfiguracao([]), { lote: 40, pausaMs: 700, idadeMaximaDias: 30 })
  assert.deepEqual(lerConfiguracao(['--lote=20', '--pausa-ms=0', '--idade-maxima-dias=7']), { lote: 20, pausaMs: 0, idadeMaximaDias: 7 })
  assert.throws(() => lerConfiguracao(['--lote=0']), /lote precisa/)
  assert.throws(() => lerConfiguracao(['--lote=abc']), /Valor inválido/)
  assert.throws(() => lerConfiguracao(['--cookie=x']), /Opção desconhecida/)
})

test('divide em lotes e espera cresce a cada tentativa', () => {
  assert.deepEqual(lote([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]])
  assert.deepEqual(lote([], 40), [])
  assert.equal(esperaAntesDaTentativa(1, 700), 1400)
  assert.equal(esperaAntesDaTentativa(2, 700), 2800)
})

test('descreve a requisição sem expor a consulta inteira', () => {
  assert.equal(descreverRequisicao({ list: 'allpages', apnamespace: 0 }), 'listagem de títulos do namespace 0')
  assert.equal(descreverRequisicao({ prop: 'imageinfo' }), 'lote de informações de imagens')
  assert.equal(descreverRequisicao({ prop: 'info|revisions' }), 'lote de páginas')
})

test('leitura de JSON recusa resposta HTML do Cloudflare', () => {
  assert.equal(lerRespostaJson('<html>Just a moment</html>'), null)
  assert.deepEqual(lerRespostaJson('{"query":{}}'), { query: {} })
})

test('o conjunto de namespaces é o da captura: artigo, predefinição, categoria e módulo', () => {
  assert.deepEqual(NAMESPACES_TEXTO, [0, 10, 14, 828])
})

test('enumeração parcial lista os namespaces que faltam e os títulos já listados', () => {
  const enumeracao = {
    namespaces: {
      0: { concluido: true, continuacao: null, titulos: ['A', 'B'] },
      10: { concluido: false, continuacao: { apcontinue: 'Template:M' }, titulos: ['Template:L'] },
    },
  }
  assert.deepEqual(namespacesIncompletos(enumeracao, [0, 10, 14]), [10, 14])
  assert.deepEqual(titulosDaEnumeracao(enumeracao, [0, 10, 14]), ['A', 'B', 'Template:L'])
})

test('poda remove do cache a página que sumiu da enumeração e mantém as demais', () => {
  const estado = {
    paginas: { A: { title: 'A' }, B: { title: 'B' } },
    ausentes: { B: { motivo: 'x' }, C: { motivo: 'y' } },
  }
  assert.deepEqual(podarCache(estado, ['A']), ['B'])
  assert.deepEqual(Object.keys(estado.paginas), ['A'])
  assert.deepEqual(Object.keys(estado.ausentes), [])
})

test('texto vazio é contado e listado; página com texto não entra', () => {
  const paginas = {
    'Game Map': { title: 'Game Map', wikitext: '' },
    Alice: { title: 'Alice', wikitext: 'texto' },
    Salmet: { title: 'Salmet', wikitext: '' },
  }
  assert.deepEqual(resumoSemTexto(paginas), { quantidade: 2, titulos: ['Game Map', 'Salmet'] })
  assert.deepEqual(resumoSemTexto({}), { quantidade: 0, titulos: [] })
})

test('registro de bloqueio grava cada título pendente como blocked e os namespaces incompletos', () => {
  const registro = registrarBloqueio({
    http: 403,
    pagina: 'lote de páginas',
    horario: '2026-12-28T10:00:00.000Z',
    pendentes: ['C', 'D'],
    namespacesIncompletos: [10, 828],
  })
  assert.deepEqual(registro, {
    http: 403,
    pagina: 'lote de páginas',
    horario: '2026-12-28T10:00:00.000Z',
    status: 'blocked',
    titulos: [
      { titulo: 'C', status: 'blocked' },
      { titulo: 'D', status: 'blocked' },
    ],
    namespacesIncompletos: [10, 828],
  })
})
