#!/usr/bin/env node
import { check, formatReport } from '../packages/site-check/src/index.js'
import { localizeReport, translate } from '../packages/site-check/src/language.js'
import { FIVE_CAPSULE_DIRS, PROGRESSIVE_WEDGES } from '../packages/blueprints/src/index.js'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const args = process.argv.slice(2)
const json = args.includes('--json')
let lang = /^ja(?:[_.@-]|$)/iu.test(process.env.LANG ?? '') ? 'ja' : 'en'
// Select the output language before parsing so help and errors use it too.
const languageAt = args.indexOf('--lang')
if (['en', 'ja'].includes(args[languageAt + 1]) && languageAt >= 0) lang = args[languageAt + 1]
const help = () => lang === 'en' ? `Usage: flap check <URL|HTML file|folder> [--lang en|ja] [--json] [--base-url <public URL>] [--facts price,area,booking] [--baseline <previous JSON>]

Examples:
  flap check https://flapbase.com --lang en
  flap check examples/cosmetics/index.html --json
  flap check examples/travel --base-url https://example.com/

Language: --lang overrides LANG; Japanese for ja, English otherwise.
Business workflows: flap business list | inspect/local-base <business key> | prepare/run <business key> <execution key> <JSON file> | check-cloud
Workspace governance: flap overview [--self-loop] [--json] | flap observer --input '<json>' [--json] | flap briefing [--input '<json>'] [--json] | flap growth [--months N] [--input '<json>'] [--json]
Progressive adoption: flap wedges [--json] | flap init [dir] [--json]
Exit codes: 0 check complete, 1 input or fetch error
` : `使い方: flap check <URL|HTML ファイル|フォルダ> [--lang en|ja] [--json] [--base-url <公開 URL>] [--facts price,area,booking] [--baseline <前回の json>]

例:
  flap check https://flapbase.com
  flap check examples/cosmetics/index.html --json
  flap check examples/travel --base-url https://example.com/

言語: --lang を優先。LANG が ja なら日本語、それ以外は英語。
事業ワークフロー: flap business list | inspect/local-base <事業キー> | prepare/run <事業キー> <実行キー> <入力JSON> | check-cloud
ワークスペース統治・成長試算: flap overview [--self-loop] [--json] | flap observer --input '<json>' [--json] | flap briefing [--input '<json>'] [--json] | flap growth [--months N] [--input '<json>'] [--json]
段階的導入・5カプセル初期化: flap wedges [--json] | flap init [dir] [--json]
終了コード: 0 点検完了、1 取得や入力のエラー
`
try {
  if (['overview', 'observer', 'briefing', 'growth'].includes(args[0]) && !args.includes('--help') && !args.includes('-h')) {
    const { runGovernanceCliCommand } = await import('./governance.js')
    const out = runGovernanceCliCommand(args[0], args.slice(1))
    process.stdout.write(out)
  } else if (args[0] === 'wedges') {
    if (json) process.stdout.write(JSON.stringify({ wedges: PROGRESSIVE_WEDGES, capsules: FIVE_CAPSULE_DIRS }, null, 2) + '\n')
    else {
      for (const w of PROGRESSIVE_WEDGES) process.stdout.write(`${w.packageName}: ${w.role} (${w.upgradePath})\n`)
    }
  } else if (args[0] === 'init') {
    const targetArg = args[1] && !args[1].startsWith('-') ? args[1] : '.'
    const targetDir = resolve(targetArg)
    const created = []
    for (const dir of FIVE_CAPSULE_DIRS) {
      const full = join(targetDir, dir)
      await mkdir(full, { recursive: true })
      created.push(dir)
    }
    const baseFile = join(targetDir, '.base', 'project.base.json')
    try {
      await stat(baseFile)
    } catch {
      await writeFile(baseFile, JSON.stringify({
        version: 1,
        kind: 'flap-progressive-base',
        capsules: FIVE_CAPSULE_DIRS,
        domains: [],
      }, null, 2) + '\n', 'utf8')
    }
    if (json) process.stdout.write(JSON.stringify({ root: targetDir, capsules: created }, null, 2) + '\n')
    else process.stdout.write(`Initialized 5-capsule structure in ${targetDir}: ${created.join(', ')}\n`)
  } else if (args[0] === 'business' && !args.includes('--help') && !args.includes('-h')) {
    const { businessCommand } = await import('./business.js')
    const businessArgs = args.slice(1)
    if (languageAt >= 1) {
      if (!['en', 'ja'].includes(args[languageAt + 1])) throw new Error('--lang は en または ja を指定してください。')
      businessArgs.splice(languageAt - 1, 2)
    }
    const output = await businessCommand(businessArgs.filter(arg => arg !== '--json'), {
      token: process.env.FLAPBASE_MCP_ACCESS_TOKEN,
    })
    process.stdout.write(JSON.stringify(output, null, 2) + '\n')
  } else if (args.length === 0 || args.includes('--help') || args.includes('-h')) process.stdout.write(help())
  else if (args.length === 1 && args[0] === '--version') process.stdout.write('0.1.3\n')
  else {
    const [command, input, ...options] = args
    if (command !== 'check' || !input || input.startsWith('-')) throw new Error('点検する URL、HTML ファイル、フォルダを指定してください。')
    let baseUrl, facts, baseline
    for (let i = 0; i < options.length; i++) {
      if (options[i] === '--json') continue
      if (options[i] === '--lang') {
        if (!['en', 'ja'].includes(options[i + 1])) throw new Error('--lang は en または ja を指定してください。')
        lang = options[++i]
        continue
      }
      if (options[i] === '--base-url' && options[i + 1]) {
        let parsed
        try { parsed = new URL(options[++i]) } catch { throw new Error('基準の URL は認証情報やクエリのない HTTPS URL にしてください。') }
        if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.search || parsed.hash) throw new Error('基準の URL は認証情報やクエリのない HTTPS URL にしてください。')
        baseUrl = parsed.href
      } else if (options[i] === '--facts' && options[i + 1] && !options[i + 1].startsWith('--')) facts = options[++i]
      else if (options[i] === '--baseline' && options[i + 1] && !options[i + 1].startsWith('--')) {
        const path = options[++i]
        const info = await stat(path)
        if (!info.isFile() || info.size > 32 * 1024 * 1024) throw new Error('前回の JSON は32 MiB 以下のファイルを指定してください。')
        const text = await readFile(path, 'utf8')
        try { baseline = JSON.parse(text) } catch { throw new Error('前回のファイルを JSON として読めません。') }
      } else throw new Error('使えないオプションです。--help で使い方を確認してください。')
    }
    if (baseUrl && /^https?:\/\//iu.test(input)) throw new Error('--base-url は HTML ファイルかフォルダに使います。')
    const result = await check(input, { baseUrl, facts, baseline })
    process.stdout.write(json ? JSON.stringify(localizeReport(result, lang), null, 2) + '\n'
      : formatReport(result, { lang }))
  }
} catch (error) {
  const code = error.code ?? (args[0] === 'business' ? 'business.command_failed' : 'input.invalid')
  const message = code === 'ENOENT' ? '指定したファイルかフォルダが見つかりません。'
    : args[0] === 'business' || error.code?.startsWith('file.') || error.code?.startsWith('folder.') || error.code?.startsWith('url.') || !error.code
      ? error.message : '点検を完了できませんでした。'
  const localized = lang === 'en' ? translate(message) : message
  if (json) process.stdout.write(JSON.stringify({ version: 'flapbase.site-check-error/v1', error: { code, message: localized } }) + '\n')
  else process.stderr.write(`${lang === 'en' ? 'Check failed' : '点検できません'}: ${localized.replace(/[\u0000-\u001f\u007f-\u009f]/gu, '')}\n`)
  process.exitCode = 1
}
