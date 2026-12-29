export const NAMESPACES_TEXTO = [0, 10, 14, 828]
export const LOTE_PADRAO = 40
export const PAUSA_PADRAO_MS = 700
export const IDADE_MAXIMA_PADRAO_DIAS = 30
export const TENTATIVAS_MAXIMAS = 3
export const EXTENSOES_IMAGEM = ['png', 'jpg', 'jpeg', 'webp']

const PNG_ASSINATURA = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

export class BloqueioCloudflareError extends Error {
  constructor({ http = 403, pagina = '', horario = '' } = {}) {
    super('A wiki oficial bloqueou a sessão com HTTP 403 do Cloudflare.')
    this.name = 'BloqueioCloudflareError'
    this.http = http
    this.pagina = pagina
    this.horario = horario
  }
}

export function mensagemBloqueio({ pagina, horario }) {
  return `A wiki oficial devolveu HTTP 403 (Cloudflare) em ${pagina} às ${horario}. A captura parou e o parcial foi preservado. Abra o Chrome com a depuração remota, passe pela verificação em https://coralisland.wiki, confirme que a página carregou e rode o script de novo. Não há nova tentativa automática.`
}

export function dataIso(data = new Date()) {
  return data.toISOString().slice(0, 10)
}

export function horaIso(data = new Date()) {
  return data.toISOString()
}

export function lerConfiguracao(argumentos = []) {
  const valores = {
    lote: LOTE_PADRAO,
    pausaMs: PAUSA_PADRAO_MS,
    idadeMaximaDias: IDADE_MAXIMA_PADRAO_DIAS,
  }
  const campos = {
    '--lote': 'lote',
    '--pausa-ms': 'pausaMs',
    '--idade-maxima-dias': 'idadeMaximaDias',
  }
  for (const argumento of argumentos) {
    const [opcao, valor] = argumento.split('=')
    const campo = campos[opcao]
    if (!campo) {
      throw new Error(`Opção desconhecida: ${opcao}.`)
    }
    const numero = Number(valor)
    if (!Number.isInteger(numero) || numero < 0) {
      throw new Error(`Valor inválido para ${opcao}: ${valor}.`)
    }
    valores[campo] = numero
  }
  if (valores.lote < 1) {
    throw new Error('O tamanho do lote precisa ser pelo menos 1.')
  }
  return valores
}

export function lote(valores, tamanho) {
  const grupos = []
  for (let indice = 0; indice < valores.length; indice += tamanho) {
    grupos.push(valores.slice(indice, indice + tamanho))
  }
  return grupos
}

export function continuacaoDaResposta(resposta) {
  return resposta?.continue ?? null
}

export function parametrosComContinuacao(base, continuacao) {
  return continuacao ? { ...base, ...continuacao } : { ...base }
}

export function lerRespostaJson(texto) {
  try {
    return JSON.parse(texto)
  } catch {
    return null
  }
}

export function reagirResposta(status) {
  if (status >= 200 && status < 300) {
    return 'ok'
  }
  if (status === 403) {
    return 'bloqueio'
  }
  if (status === 429 || status >= 500) {
    return 'transitorio'
  }
  return 'erro'
}

export function esperaAntesDaTentativa(tentativa, pausaMs) {
  return pausaMs * 2 * tentativa
}

export function descreverRequisicao(parametros) {
  if (parametros.list) {
    return `listagem de títulos do namespace ${parametros.apnamespace}`
  }
  if (parametros.prop === 'imageinfo') {
    return 'lote de informações de imagens'
  }
  if (parametros.prop) {
    return 'lote de páginas'
  }
  return 'consulta da wiki'
}

export function mesclarPaginasApi(acumulado, paginas) {
  for (const pagina of paginas ?? []) {
    if (pagina.missing === true) {
      continue
    }
    const atual = acumulado[pagina.title] ?? {
      ns: pagina.ns,
      title: pagina.title,
      redirect: Boolean(pagina.redirect),
      categories: [],
    }
    atual.pageid = pagina.pageid ?? atual.pageid
    const revisao = pagina.revisions?.[0]
    if (typeof revisao?.slots?.main?.content === 'string') {
      atual.wikitext = revisao.slots.main.content
      atual.timestamp = revisao.timestamp
      atual.revid = revisao.revid
    }
    for (const categoria of pagina.categories ?? []) {
      if (!atual.categories.includes(categoria.title)) {
        atual.categories.push(categoria.title)
      }
    }
    acumulado[pagina.title] = atual
  }
  return acumulado
}

export function retomadaDeNamespace(enumeracao, ns) {
  const estado = enumeracao?.[ns]
  return {
    concluido: Boolean(estado?.concluido),
    continuacao: estado?.continuacao ?? null,
  }
}

export function diasEntre(inicioIso, fimIso) {
  return (Date.parse(fimIso) - Date.parse(inicioIso)) / 86400000
}

export function dentroDaIdade(capturadoEm, { agora, idadeMaximaDias }) {
  return diasEntre(capturadoEm, agora) <= idadeMaximaDias
}

function timestampDeRevisaoValido(timestamp) {
  if (typeof timestamp !== 'string' || !Number.isFinite(Date.parse(timestamp))) {
    return false
  }
  const iso = new Date(timestamp).toISOString()
  return timestamp === iso || timestamp === iso.replace(/\.000Z$/, 'Z')
}

export function dadosDePaginaValidos(pagina) {
  return Boolean(pagina) &&
    Number.isInteger(pagina.ns) && Array.isArray(pagina.categories) &&
    Number.isSafeInteger(pagina.pageid) && pagina.pageid > 0 &&
    Number.isSafeInteger(pagina.revid) && pagina.revid > 0 &&
    timestampDeRevisaoValido(pagina.timestamp) &&
    typeof pagina.wikitext === 'string'
}

export function paginaValida(pagina, { agora, idadeMaximaDias }) {
  return dadosDePaginaValidos(pagina) && dentroDaIdade(pagina.capturadoEm, { agora, idadeMaximaDias })
}

export function titulosPendentes(titulos, paginas, { agora, idadeMaximaDias, ausentes = {} }) {
  return titulos.filter((titulo) => {
    if (paginaValida(paginas[titulo], { agora, idadeMaximaDias })) {
      return false
    }
    const ausente = ausentes[titulo]
    return !(ausente && dentroDaIdade(ausente.capturadoEm, { agora, idadeMaximaDias }))
  })
}

export function removerComentarios(wikitext) {
  return String(wikitext ?? '').replace(/<!--[\s\S]*?-->/g, '')
}

function blocoDeModelo(texto, inicio) {
  let profundidade = 0
  for (let indice = inicio; indice < texto.length - 1; indice += 1) {
    const par = texto.slice(indice, indice + 2)
    if (par === '{{') {
      profundidade += 1
      indice += 1
    } else if (par === '}}') {
      profundidade -= 1
      indice += 1
      if (profundidade === 0) {
        return texto.slice(inicio, indice + 1)
      }
    }
  }
  return null
}

export function limparLink(valor) {
  return String(valor ?? '')
    .replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

export function campoInformado(valor) {
  const texto = limparLink(valor)
  return texto
    ? { valor: texto, status: 'informed' }
    : { valor: null, status: 'missing' }
}

export function extrairArquivos(valor) {
  const arquivos = []
  for (const encontrado of String(valor ?? '').matchAll(/(?:File:)?([^|\n<>=[\]{}]+?\.(?:png|jpe?g|webp|gif))\b/gi)) {
    const nome = encontrado[1].trim()
    if (!arquivos.includes(nome)) {
      arquivos.push(nome)
    }
  }
  return arquivos
}

const CAMPOS_PERSONAGEM = ['birthday', 'dateable', 'friendship', 'gender', 'residence', 'occupation']

export function extrairInfoboxPersonagem(wikitext) {
  const texto = removerComentarios(wikitext)
  const inicio = texto.search(/\{\{\s*Infobox character/i)
  const bloco = inicio < 0 ? null : blocoDeModelo(texto, inicio)
  if (!bloco) {
    return { encontrado: false, campos: {}, imagens: [] }
  }

  const brutos = {}
  let chaveAtual = null
  for (const linha of bloco.replace(/\}\}\s*$/, '').split('\n')) {
    const parametro = /^\|\s*([A-Za-z_]+)\s*=(.*)$/.exec(linha)
    if (parametro) {
      chaveAtual = parametro[1].toLowerCase()
      brutos[chaveAtual] = parametro[2]
    } else if (chaveAtual && linha.trim()) {
      brutos[chaveAtual] = `${brutos[chaveAtual]}\n${linha}`
    }
  }

  const chaves = new Set([...CAMPOS_PERSONAGEM, ...Object.keys(brutos)])
  const campos = {}
  for (const chave of chaves) {
    if (chave !== 'image') {
      campos[chave] = campoInformado(brutos[chave])
    }
  }
  return {
    encontrado: true,
    campos,
    imagens: extrairArquivos(brutos.image ?? ''),
  }
}

export function selecionarIlustracoes(arquivos) {
  if (arquivos.length === 1) {
    return [...arquivos]
  }
  return arquivos.filter((arquivo) => /portrait|icon/i.test(arquivo))
}

export function chaveArquivo(nome) {
  const limpo = String(nome ?? '')
    .trim()
    .replace(/^file:/i, '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return limpo.charAt(0).toUpperCase() + limpo.slice(1)
}

export function extensaoPermitida(nome) {
  const extensao = /\.([a-z0-9]+)$/i.exec(String(nome ?? ''))?.[1]?.toLowerCase()
  return EXTENSOES_IMAGEM.includes(extensao)
}

export function caminhoAsset(nome) {
  const slug = chaveArquivo(nome).toLowerCase().replace(/[^a-z0-9.]+/g, '-')
  return `npc/${slug}`
}

export function indexarImageinfo(query, pedidos) {
  const aliases = new Map()
  for (const campo of ['normalized', 'redirects']) {
    const entradas = query[campo] ?? []
    if (!Array.isArray(entradas) || entradas.some((entrada) => !entrada?.from || !entrada?.to)) {
      throw new Error('Resposta inválida da API da wiki: aliases de imagem inválidos.')
    }
    for (const entrada of entradas) {
      aliases.set(chaveArquivo(entrada.from), chaveArquivo(entrada.to))
    }
  }
  const paginas = new Map(query.pages.map((pagina) => [chaveArquivo(pagina.title), pagina]))

  const resultado = new Map()
  for (const pedido of pedidos) {
    const chave = chaveArquivo(pedido)
    let alvo = chave
    for (let passo = 0; passo < 5 && aliases.has(alvo); passo += 1) {
      alvo = aliases.get(alvo)
    }
    const pagina = paginas.get(alvo)
    if (!pagina) {
      throw new Error(`Resposta inválida da API da wiki: falta o resultado de imagem para "${pedido}".`)
    }
    const info = pagina.missing !== true ? pagina.imageinfo?.[0] : null
    resultado.set(chave, info ? { ...info, arquivoResolvido: alvo } : null)
  }
  return resultado
}

export function tipoImagem(bytes) {
  const buffer = Buffer.from(bytes)
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(PNG_ASSINATURA)) {
    return 'png'
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg'
  }
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return 'webp'
  }
  return null
}

export function contarStatuses(entradas) {
  const contagem = { planejados: entradas.length, capturados: 0, ausentes: 0, bloqueados: 0, ignorados: 0, pendentes: 0 }
  const campos = {
    captured: 'capturados',
    missing: 'ausentes',
    invalid: 'ausentes',
    error: 'ausentes',
    blocked: 'bloqueados',
    skipped: 'ignorados',
  }
  for (const entrada of entradas) {
    const campo = campos[entrada.status]
    if (campo) {
      contagem[campo] += 1
    } else {
      contagem.pendentes += 1
    }
  }
  return contagem
}

export function fechamento(contagem) {
  const soma = contagem.capturados + contagem.ausentes + contagem.bloqueados + contagem.ignorados
  return { fecha: soma === contagem.planejados, diferenca: contagem.planejados - soma }
}

export function marcarBloqueados(entradas, { http, pagina, horario }) {
  return entradas.map((entrada) =>
    entrada.status === 'planned'
      ? { ...entrada, status: 'blocked', http, pagina, horario, motivo: `HTTP ${http} do Cloudflare` }
      : entrada,
  )
}

export function namespacesIncompletos(enumeracao, namespaces = NAMESPACES_TEXTO) {
  return namespaces.filter((ns) => !enumeracao?.namespaces?.[ns]?.concluido)
}

export function titulosDaEnumeracao(enumeracao, namespaces = NAMESPACES_TEXTO) {
  const titulos = new Set()
  for (const ns of namespaces) {
    for (const titulo of enumeracao?.namespaces?.[ns]?.titulos ?? []) {
      titulos.add(titulo)
    }
  }
  return [...titulos]
}

export function podarCache(estado, titulos) {
  const vivos = new Set(titulos)
  const removidos = []
  for (const titulo of Object.keys(estado.paginas)) {
    if (!vivos.has(titulo)) {
      delete estado.paginas[titulo]
      removidos.push(titulo)
    }
  }
  for (const titulo of Object.keys(estado.ausentes)) {
    if (!vivos.has(titulo)) {
      delete estado.ausentes[titulo]
    }
  }
  return removidos.sort()
}

export function resumoSemTexto(paginas) {
  const titulos = Object.values(paginas)
    .filter((pagina) => pagina.wikitext === '')
    .map((pagina) => pagina.title)
    .sort()
  return { quantidade: titulos.length, titulos }
}

export function registrarBloqueio({ http, pagina, horario, pendentes = [], namespacesIncompletos: incompletos = [] }) {
  return {
    http,
    pagina,
    horario,
    status: 'blocked',
    titulos: pendentes.map((titulo) => ({ titulo, status: 'blocked' })),
    namespacesIncompletos: [...incompletos],
  }
}
