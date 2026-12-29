import assert from 'node:assert/strict'
import test from 'node:test'
import { BloqueioCloudflareError } from './wiki-capture-utils.mjs'
import { baixarBytes, chamarApi } from './wiki-capture-io.mjs'

function paginaFalsa(respostas) {
  const chamadas = []
  return {
    chamadas,
    async evaluate(_funcao, url) {
      chamadas.push(url)
      const resposta = respostas.shift()
      if (!resposta) {
        throw new Error('sem resposta preparada')
      }
      return resposta
    },
  }
}

test('HTTP 403 interrompe a chamada sem retentativa e informa o bloqueio', async () => {
  const pagina = paginaFalsa([{ status: 403, texto: '<html>Just a moment</html>' }])
  await assert.rejects(
    () => chamarApi(pagina, { action: 'query', list: 'allpages', apnamespace: 0 }, 0),
    (erro) => erro instanceof BloqueioCloudflareError && erro.http === 403 && /listagem de títulos/.test(erro.pagina),
  )
  assert.equal(pagina.chamadas.length, 1)
})

test('erro transitório é tentado de novo e depois devolve o JSON', async () => {
  const pagina = paginaFalsa([
    { status: 503, texto: '' },
    { status: 200, texto: '{"query":{"allpages":[{"title":"Alice"}]}}' },
  ])
  const dados = await chamarApi(pagina, { action: 'query' }, 0)
  assert.deepEqual(dados.query.allpages, [{ title: 'Alice' }])
  assert.equal(pagina.chamadas.length, 2)
})

test('HTTP 404 não é retentado e vira erro com o código HTTP', async () => {
  const pagina = paginaFalsa([{ status: 404, texto: '' }])
  await assert.rejects(() => chamarApi(pagina, { action: 'query' }, 0), /HTTP 404/)
  assert.equal(pagina.chamadas.length, 1)
})

test('erro da API é reportado sem retentativa', async () => {
  const pagina = paginaFalsa([{ status: 200, texto: '{"error":{"code":"badtoken"}}' }])
  await assert.rejects(() => chamarApi(pagina, { action: 'query' }, 0), /badtoken/)
  assert.equal(pagina.chamadas.length, 1)
})

test('HTTP 200 sem dados da consulta não vira sucesso', async () => {
  for (const parametros of [
    { list: 'allpages', apnamespace: 0 },
    { prop: 'info|revisions|categories', titles: 'Alice' },
    { prop: 'imageinfo', titles: 'File:Alice.png' },
  ]) {
    const pagina = paginaFalsa([{ status: 200, texto: '{}' }])
    await assert.rejects(() => chamarApi(pagina, { action: 'query', ...parametros }, 0), /Resposta inválida da API da wiki/)
  }
})

test('imageinfo distingue um arquivo ausente de metadados incompletos', async () => {
  const parametros = { action: 'query', prop: 'imageinfo', titles: 'File:Alice.png' }
  const incompleta = paginaFalsa([{ status: 200, texto: '{"query":{"pages":[{"title":"File:Alice.png"}]}}' }])
  await assert.rejects(() => chamarApi(incompleta, parametros, 0), /Resposta inválida da API da wiki/)

  const ausente = paginaFalsa([{ status: 200, texto: '{"query":{"pages":[{"title":"File:Alice.png","missing":true}]}}' }])
  const dados = await chamarApi(ausente, parametros, 0)
  assert.equal(dados.query.pages[0].missing, true)
})

test('imagem com 403 vira bloqueio com a URL e sem retentativa', async () => {
  const pagina = paginaFalsa([{ status: 403, tipo: 'text/html', base64: '' }])
  await assert.rejects(
    () => baixarBytes(pagina, 'https://coralisland.wiki/w/images/a/a5/Alice_portrait.png', 0),
    (erro) => erro instanceof BloqueioCloudflareError && erro.pagina.endsWith('Alice_portrait.png'),
  )
  assert.equal(pagina.chamadas.length, 1)
})

test('imagem válida devolve os bytes decodificados', async () => {
  const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const pagina = paginaFalsa([{ status: 200, tipo: 'image/png', base64: bytes.toString('base64') }])
  const resultado = await baixarBytes(pagina, 'https://coralisland.wiki/x.png', 0)
  assert.equal(resultado.tipo, 'image/png')
  assert.deepEqual(resultado.bytes, bytes)
})
