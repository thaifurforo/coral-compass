import { join } from 'node:path'
import { connectOfficialWiki } from './wiki-chrome-session.mjs'
import { BloqueioCloudflareError, dataIso, lerConfiguracao, mensagemBloqueio } from './wiki-capture-utils.mjs'
import { RAIZ_INGEST, chamarApi, lerJsonSeExistir } from './wiki-capture-io.mjs'
import { ARQUIVO_PARCIAL, executarCapturaTexto } from './wiki-capture-texto.mjs'

async function main() {
  const config = lerConfiguracao(process.argv.slice(2))
  const sessao = await connectOfficialWiki()
  try {
    const { final, removidas } = await executarCapturaTexto({
      raiz: RAIZ_INGEST,
      page: sessao.page,
      chamar: chamarApi,
      config,
      agora: dataIso(),
      log: console.log,
    })
    console.log(JSON.stringify({ fechamento: final.fechamento, resumo: final.resumo, removidas: removidas.length }, null, 2))
    console.log('gravado em .ingest/wiki-pages.json')
  } catch (erro) {
    if (erro instanceof BloqueioCloudflareError) {
      const bloqueio = lerJsonSeExistir(join(RAIZ_INGEST, ARQUIVO_PARCIAL))?.bloqueio
      console.error(mensagemBloqueio(erro))
      console.error(
        `Registrado em .ingest/${ARQUIVO_PARCIAL}: ${bloqueio?.titulos.length ?? 0} títulos como blocked; namespaces incompletos: ${bloqueio?.namespacesIncompletos.join(', ') || 'nenhum'}.`,
      )
      process.exitCode = 2
      return
    }
    throw erro
  } finally {
    await sessao.browser.close()
  }
}

main().catch((erro) => {
  console.error(erro instanceof Error ? erro.message : erro)
  process.exitCode = process.exitCode || 1
})
