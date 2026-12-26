import { ESLint } from 'eslint'

const eslint = new ESLint({
  overrideConfigFile: 'eslint.config.js',
  ignore: false,
})

const results = await eslint.lintFiles(['fixtures/ui-imports-repository.ts'])
const messages = results.flatMap((result) => result.messages.map((message) => message.message))
const remediation = 'mova a leitura e a gravação para Repository'

if (!messages.some((message) => message.includes(remediation))) {
  console.error('O lint deveria bloquear o import da UI para Repository com a mensagem de remediação.')
  console.error(messages.join('\n') || 'Nenhuma mensagem de lint foi devolvida.')
  process.exit(1)
}

console.log('Import da UI para Repository bloqueado com a mensagem de remediação.')
