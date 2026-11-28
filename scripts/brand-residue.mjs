#!/usr/bin/env node
/**
 * 品牌改名残留检查（ZeoKeel* → SanyunBuddy / 三云Buddy）。
 *
 * 为什么不是「全仓不许出现 zeokeel」：仓库里绝大多数 zeokeel 是**内部标识**
 * （Cordis 事件 `zeokeel/session-changed`、插件名 `zeokeel-wasm-apps-host`、
 * DOM id `zeokeel-foot-menu-trigger`、`@zeokeel/*` scope、`ZEOKEEL_*` 环境变量、
 * Go module path），这些按方案第 4 节保留。所以判据反过来：只检**必须改**的那几类字面量。
 * 每条规则带 id 与目标值，命中即报「该行应变成什么」。
 *
 * 唯一真源：docs/planning/2026-11-28-sanyunbuddy-rebrand.md 第 2 节。
 *
 * 用法：
 *   node scripts/brand-residue.mjs                        # 全仓
 *   node scripts/brand-residue.mjs --scope packages/host/desktop
 *   node scripts/brand-residue.mjs --scope server --max 500
 *
 * 退出码：0 = 无残留；1 = 有残留；2 = 用法错误。
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/**
 * 必须改的字面量（顺序无关，只用于检出）。`to` 是替换后的样子，仅用于报错提示。
 * @type {readonly {id: string, pattern: RegExp, to: string}[]}
 */
const RULES = [
  { id: 'repo-org', pattern: /github\.com\/zeokeel\/ZeoKeel-Harness/gu, to: 'github.com/xj4007/SanyunBuddy' },
  { id: 'repo-slug', pattern: /zeokeel\/ZeoKeel-Harness/gu, to: 'xj4007/SanyunBuddy' },
  { id: 'display-name', pattern: /ZeoKeel Harness/gu, to: 'SanyunBuddy（中文面 三云Buddy）' },
  { id: 'camel-name', pattern: /ZeoKeel/gu, to: 'SanyunBuddy' },
  { id: 'app-id', pattern: /com\.zeokeel\.harness/gu, to: 'com.sanyunbuddy.app' },
  { id: 'slug-kebab', pattern: /zeokeel-harness/gu, to: 'sanyunbuddy' },
  { id: 'server-binary', pattern: /zeokeel-server/gu, to: 'sanyunbuddy-server' },
  { id: 'app-compile', pattern: /zeokeel-app-compile/gu, to: 'sanyunbuddy-app-compile' },
  { id: 'app-builder', pattern: /zeokeel-app-builder/gu, to: 'sanyunbuddy-app-builder' },
  { id: 'app-scheme', pattern: /zeokeel-app:\/\//gu, to: 'sanyunbuddy-app://' },
  { id: 'deep-link', pattern: /zeokeel:\/\//gu, to: 'sanyunbuddy://' },
  { id: 'app-header', pattern: /X-ZeoKeel-/gu, to: 'X-SanyunBuddy-' },
  { id: 'site-domain', pattern: /(?<![\w.-])(?:www\.)?zeokeel\.com/gu, to: 'sanyunbuddy.sycjlht.com' },
  { id: 'download-domain', pattern: /release\.zeokeel\.com/gu, to: 'download.sanyunbuddy.sycjlht.com' },
  { id: 'placeholder-domain', pattern: /zeokeel\.example\.com/gu, to: 'sanyunbuddy.example.com' },
  { id: 'image-dir', pattern: /\/opt\/zeokeel/gu, to: '/opt/sanyunbuddy' },
  { id: 'deploy-dir', pattern: /zeokeel-data/gu, to: 'sanyunbuddy-data' },
  { id: 'telemetry-release', pattern: /zeokeel-desktop/gu, to: 'sanyunbuddy-desktop' },
  { id: 'glitchtip-org', pattern: /zeokeel-web\b/gu, to: 'sanyunbuddy-web' },
  { id: 'test-db', pattern: /zeokeel_tmpl/gu, to: 'sanyunbuddy_tmpl' },
  { id: 'app-config-file', pattern: /zeokeel\.app\.json/gu, to: 'sanyunbuddy.app.json' },
  { id: 'provenance-dir', pattern: /\.zeokeel(?![-.\w])/gu, to: '.sanyunbuddy' },
]

/**
 * 故意保留的内部标识：先在行内抹掉这些片段，再套 RULES，避免把 Go module path
 * 里的 `zeokeel-harness` 当成「该改的 slug」。@type {readonly RegExp[]}
 */
const KEEP_FRAGMENTS = [
  /github\.com\/zeokeel\/zeokeel-harness\/server/gu, // Go module path（保留）
]

/**
 * **逐行**豁免：只给「判据本身必须写出旧值」的行用 —— 这类行不是残留，是登记。
 *
 * 目前只有一条：`scripts/check-no-real-domains.mjs` 的 `ALLOWED_DOMAINS` 要登记旧品牌
 * 注册域，才能放行**不可变历史文档**（`docs/decisions|releases|planning`、`docs/AUDIT-*`
 * 以及迁移方案正文）里保留的旧域名。那批目录按方案第 4 节不改写，删掉登记会让域名守卫
 * 对历史文档永久红（实测 43 处命中），而这两条判据互相矛盾，只能在这里登记一行。
 * 活面代码没有豁免；新增业务字面量请改代码，不要往这张表里加。@type {readonly {file: string, pattern: RegExp, why: string}[]}
 */
const LINE_EXEMPTIONS = [
  {
    file: 'scripts/check-no-real-domains.mjs',
    pattern: /^\s*'zeokeel\.com',$/u,
    why: 'ALLOWED_DOMAINS「旧品牌注册域（仅历史文档）」条目',
  },
]

/** 整目录跳过：依赖/产物/上游子模块。@type {readonly string[]} */
const SKIP_SEGMENTS = ['node_modules', '.git', 'dist', 'build', 'temp', '.yarn', 'deepseek-harness']

/**
 * `lib/` 不能整段跳过：它只有落在 **workspace 包根** 时才是 tsdown 派生件，
 * `server/webadmin/src/lib/**` 这类源码目录同样叫 lib（改名时漏扫过一次）。
 * @type {readonly RegExp[]}
 */
const SKIP_PATTERNS = [/^(?:packages\/[^/]+\/[^/]+|community\/fabric)\/lib\//u]

/** 前缀跳过：带日期的历史记录与本次方案自身。@type {readonly string[]} */
const SKIP_PREFIXES = ['.agents/', 'changes/', 'docs/decisions/', 'docs/releases/', 'docs/planning/', 'docs/AUDIT-', 'docs/E2E-TEST-REPORT-']

/** 本脚本自身含规则字面量，跳过自己。 */
const SELF = 'scripts/brand-residue.mjs'

/** 参与扫描的文本后缀；无后缀的 Makefile / Caddyfile.* / Dockerfile 单独放行。@type {readonly string[]} */
const TEXT_EXT = [
  '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json', '.md', '.mdc', '.mdx', '.go', '.mod', '.sum', '.yml', '.yaml', '.astro',
  '.html', '.css', '.scss', '.sh', '.ps1', '.patch', '.txt', '.svg', '.toml', '.nsh', '.plist', '.conf', '.service',
]

/** @param {string} file */
function isTextCandidate(file) {
  const base = path.posix.basename(file)
  if (base === 'Makefile' || base === 'Dockerfile' || base.startsWith('Caddyfile') || base.startsWith('Makefile.')) return true
  return TEXT_EXT.includes(path.posix.extname(base))
}

/** @param {string} file */
function isSkipped(file) {
  if (file === SELF) return true
  const segments = file.split('/')
  if (segments.some((segment) => SKIP_SEGMENTS.includes(segment) || segment.startsWith('.e2e-'))) return true
  if (SKIP_PATTERNS.some((pattern) => pattern.test(file))) return true
  return SKIP_PREFIXES.some((prefix) => file.startsWith(prefix))
}

/** @param {string} line */
function matchedRules(line) {
  let probe = line
  for (const fragment of KEEP_FRAGMENTS) probe = probe.replace(fragment, '<keep>')
  /** @type {string[]} */
  const hits = []
  for (const rule of RULES) {
    rule.pattern.lastIndex = 0
    if (rule.pattern.test(probe)) hits.push(`${rule.id}→${rule.to}`)
  }
  return hits
}

/**
 * @param {string[]} scopes 归一化后的相对路径前缀；空数组 = 全仓。
 * @param {string[]} excludes 归一化后的相对路径前缀，命中即跳过。
 * @returns {string[]}
 */
function listFiles(scopes, excludes = []) {
  const output = execFileSync('git', ['ls-files', '-z', '-c', '-o', '--exclude-standard'], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
  return String(output)
    .split('\0')
    .filter((entry) => entry !== '')
    .map((entry) => entry.replace(/\\/gu, '/'))
    .filter((file) => {
      if (isSkipped(file) || !isTextCandidate(file)) return false
      if (excludes.some((exclude) => file === exclude || file.startsWith(`${exclude}/`))) return false
      if (scopes.length === 0) return true
      return scopes.some((scope) => file === scope || file.startsWith(`${scope}/`))
    })
}

function usage() {
  return [
    '品牌改名残留检查（只检必须改的字面量）',
    '',
    '  用法: node scripts/brand-residue.mjs [--scope <路径>]... [--exclude <路径>]... [--max <条数>]',
    '',
    '  --scope    只扫某个目录/文件（可重复）；不写则全仓',
    '  --exclude  从扫描里排除某个目录/文件（可重复）',
    '  --max      最多打印多少条残留（默认 200）',
  ].join('\n')
}

const argv = process.argv.slice(2)
/** @type {string[]} */
const scopes = []
/** @type {string[]} */
const excludes = []
let max = 200

/** @param {string} raw */
function normalizePath(raw) {
  return raw.replace(/\\/gu, '/').replace(/^\.\//u, '').replace(/\/+$/u, '')
}

for (let index = 0; index < argv.length; index += 1) {
  const arg = argv[index]
  if (arg === '--scope') {
    const next = argv[index + 1]
    if (typeof next !== 'string' || next === '') {
      console.error('--scope 需要一个路径')
      process.exit(2)
    }
    scopes.push(normalizePath(next))
    index += 1
  } else if (arg === '--exclude') {
    const next = argv[index + 1]
    if (typeof next !== 'string' || next === '') {
      console.error('--exclude 需要一个路径')
      process.exit(2)
    }
    excludes.push(normalizePath(next))
    index += 1
  } else if (arg === '--max') {

    const next = Number.parseInt(String(argv[index + 1]), 10)
    if (!Number.isInteger(next) || next <= 0) {
      console.error('--max 需要一个正整数')
      process.exit(2)
    }
    max = next
    index += 1
  } else if (arg === '--help' || arg === '-h') {
    console.log(usage())
    process.exit(0)
  } else {
    console.error(`未知参数: ${String(arg)}\n\n${usage()}`)
    process.exit(2)
  }
}

const files = listFiles(scopes, excludes)
/** @type {string[]} */
const findings = []
let scanned = 0
let exempted = 0

for (const file of files) {
  let content
  try {
    content = readFileSync(path.join(ROOT, file), 'utf8')
  } catch {
    continue
  }
  if (content.includes('\u0000')) continue // 二进制伪装成文本后缀
  scanned += 1
  const lineExemptions = LINE_EXEMPTIONS.filter((entry) => entry.file === file)
  let lineNumber = 0
  for (const line of content.split(/\r?\n/u)) {
    lineNumber += 1
    if (lineExemptions.some((entry) => entry.pattern.test(line))) {
      exempted += 1
      continue
    }
    const hits = matchedRules(line)
    if (hits.length === 0) continue
    findings.push(`${file}:${lineNumber}: [${hits.join(' ')}] ${line.trim().slice(0, 180)}`)
  }
}

const shown = findings.slice(0, max)
for (const finding of shown) console.log(finding)
if (findings.length > shown.length) console.log(`… 还有 ${findings.length - shown.length} 条未打印（--max 调整）`)

const scopeLabel = scopes.length === 0 ? '全仓' : scopes.join(', ')
const exemptLabel = exempted === 0 ? '' : `；逐行豁免 ${exempted} 条登记行`
if (findings.length === 0) {
  console.log(`OK ${scopeLabel}：0 条残留（扫描 ${scanned} 个文件${exemptLabel}）`)
  process.exit(0)
}
console.error(`FAIL ${scopeLabel}：${findings.length} 条残留（扫描 ${scanned} 个文件${exemptLabel}）`)
process.exit(1)
