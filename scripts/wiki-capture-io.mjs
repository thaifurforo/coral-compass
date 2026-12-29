import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  BloqueioCloudflareError,
  TENTATIVAS_MAXIMAS,
  descreverRequisicao,
  esperaAntesDaTentativa,
  horaIso,
  lerRespostaJson,
  reagirResposta,
} from './wiki-capture-utils.mjs'

const here = dirname(fileURLToPath(import.meta.url))

export const RAIZ_INGEST = join(here, '..', '.ingest')
export const URL_API = 'https://coralisland.wiki/w/api.php'

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function gravarBytes(caminho, bytes) {
  mkdirSync(dirname(caminho), { recursive: true })
  const temporario = `${caminho}.tmp`
  writeFileSync(temporario, bytes)
  renameSync(temporario, caminho)
}

export function gravarJson(caminho, objeto) {
  gravarBytes(caminho, `${JSON.stringify(objeto)}\n`)
}

export function lerJsonSeExistir(caminho) {
  return existsSync(caminho) ? JSON.parse(readFileSync(caminho, 'utf8')) : null
}

export async function chamarApi(page, parametros, pausaMs) {
  const consulta = new URLSearchParams({ format: 'json', formatversion: '2', ...parametros }).toString()
  for (let tentativa = 1; ; tentativa += 1) {
    const resposta = await page.evaluate(async (url) => {
      const retorno = await fetch(url, { credentials: 'include' })
      return { status: retorno.status, texto: await retorno.text() }
    }, `/w/api.php?${consulta}`)

    const tipo = reagirResposta(resposta.status)
    if (tipo === 'bloqueio') {
      throw new BloqueioCloudflareError({ http: 403, pagina: descreverRequisicao(parametros), horario: horaIso() })
    }
    if (tipo === 'erro') {
      throw new Error(`A wiki respondeu HTTP ${resposta.status} para ${descreverRequisicao(parametros)}.`)
    }
    const dados = tipo === 'ok' ? lerRespostaJson(resposta.texto) : null
    if (dados?.error) {
      throw new Error(`A API da wiki recusou ${descreverRequisicao(parametros)}: ${dados.error.code}.`)
    }
    if (dados) {
      await sleep(pausaMs)
      return dados
    }
    if (tentativa >= TENTATIVAS_MAXIMAS) {
      throw new Error(
        `A wiki não respondeu bem a ${descreverRequisicao(parametros)} após ${tentativa} tentativas (HTTP ${resposta.status}).`,
      )
    }
    await sleep(esperaAntesDaTentativa(tentativa, pausaMs))
  }
}

export async function baixarBytes(page, url, pausaMs) {
  for (let tentativa = 1; ; tentativa += 1) {
    const resposta = await page.evaluate(async (alvo) => {
      const retorno = await fetch(alvo, { credentials: 'include' })
      const bytes = new Uint8Array(await retorno.arrayBuffer())
      let binario = ''
      for (let indice = 0; indice < bytes.length; indice += 8192) {
        binario += String.fromCharCode(...bytes.subarray(indice, indice + 8192))
      }
      return { status: retorno.status, tipo: retorno.headers.get('content-type') ?? '', base64: btoa(binario) }
    }, url)

    const tipo = reagirResposta(resposta.status)
    if (tipo === 'bloqueio') {
      throw new BloqueioCloudflareError({ http: 403, pagina: url, horario: horaIso() })
    }
    if (tipo === 'ok') {
      return { tipo: resposta.tipo, bytes: Buffer.from(resposta.base64, 'base64') }
    }
    if (tipo === 'erro' || tentativa >= TENTATIVAS_MAXIMAS) {
      throw new Error(`Falha ao baixar o arquivo: HTTP ${resposta.status}.`)
    }
    await sleep(esperaAntesDaTentativa(tentativa, pausaMs))
  }
}
