#!/usr/bin/env node
/**
 * npm run test:architecture [-- --json]
 *
 * Runs: registry verification + dependency/cycle/file-size checks + every
 * registered panel's reuse check. Pure Node static analysis; no browser/model.
 */
import fs from 'node:fs'
import path from 'node:path'
import { createProject } from './lib/core.mjs'
import { loadRegistry, validateRegistry } from './lib/registry.mjs'
import { evaluatePanel, evaluateAllPanels, formatPanelHuman, summarize } from './lib/panel-check.mjs'
import { compareArchitecture } from './lib/architecture.mjs'
import { BASE_ARCH } from './lib/architecture-paths.mjs'
import { evaluateGlobalReuse } from './lib/global-reuse.mjs'

function parseArgs(argv) {
  const options = { json: false, maxViolations: 8, root: process.cwd() }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--json') options.json = true
    else if (arg === '--max-violations' || arg.startsWith('--max-violations=')) {
      const value = arg.includes('=') ? arg.slice('--max-violations='.length) : argv[++i]
      options.maxViolations = Number(value)
      if (!Number.isInteger(options.maxViolations) || options.maxViolations < 0) throw new Error('--max-violations must be a non-negative integer')
    } else if (arg === '--root' || arg.startsWith('--root=')) {
      const value = arg.includes('=') ? arg.slice('--root='.length) : argv[++i]
      if (!value) throw new Error('--root requires a directory')
      options.root = path.resolve(value)
    } else if (arg === '--help' || arg === '-h') options.help = true
    else throw new Error(`unknown argument: ${arg}`)
  }
  return options
}

function main() {
  let options
  try {
    options = parseArgs(process.argv.slice(2))
  } catch (error) {
    console.error(`[architecture] ${error.message}`)
    process.exit(2)
  }
  if (options.help) {
    console.log('用法: npm run test:architecture [-- --json] [--max-violations <n>]')
    process.exit(0)
  }
  const root = options.root
  const project = createProject(root)
  let registry
  try {
    registry = loadRegistry(root)
  } catch (error) {
    console.error(`[architecture] failed to load config/panel-registry.json: ${error.message}`)
    process.exit(2)
  }
  let baseline
  try {
    baseline = JSON.parse(fs.readFileSync(path.join(root, BASE_ARCH), 'utf8'))
  } catch (error) {
    console.error(`[architecture] failed to load ${BASE_ARCH}: ${error.message}`)
    process.exit(2)
  }
  const validation = validateRegistry(project, registry)
  const evaluation = evaluateAllPanels(project, registry, validation.computed)
  const reuseSummary = summarize(evaluation.results)
  const arch = compareArchitecture(project, baseline)
  const globalReuse = evaluateGlobalReuse(project, registry, validation.computed)
  const allPanelsOk = evaluation.results.every((r) => r.ok)
  const ok = validation.issues.length === 0 && arch.ok && allPanelsOk && globalReuse.ok

  if (options.json) {
    console.log(JSON.stringify({
      ok,
      command: 'test:architecture',
      registry: { issues: validation.issues, warnings: validation.warnings, panels: registry.panels.length },
      architecture: arch,
      globalReuse,
      reuse: {
        summary: reuseSummary,
        production: evaluation.production,
        preview: evaluation.preview,
        results: evaluation.results,
      },
    }, null, 2))
    process.exit(ok ? 0 : 1)
  }

  console.log('== 不加班工作台 · 架构门禁 (test:architecture) ==')
  console.log('\n-- 1. 面板登记表核对 --')
  const sourceStudioCount = validation.studioPages.length
  const sourcePreviewCount = validation.superPages.length
  console.log(`面板登记 ${registry.panels.length} 条；源码创作页 ${sourceStudioCount} 个；源码离线预览 ${sourcePreviewCount} 个`)
  if (validation.issues.length === 0) console.log('PASS 登记表与源码注册双向一致')
  else {
    console.log(`FAIL 登记表核对 ${validation.issues.length} 项:`)
    for (const issue of validation.issues) console.log(`  - ${issue}`)
  }
  for (const warning of validation.warnings) console.log(`  WARN: ${warning}`)

  console.log('\n-- 2. 架构依赖 / 模块循环 / 文件规模 --')
  console.log(`扫描范围: ${arch.scope.codeFiles} 个代码文件 + CSS（共 ${arch.scope.sizeFiles} 个源码文件）`)
  console.log(`依赖违规: baseline ${arch.violations.baseline} -> current ${arch.violations.current}（新增 ${arch.violations.new.length} / 已消除 ${arch.violations.resolved.length}）`)
  console.log(`模块循环: baseline ${arch.cycles.baseline} -> current ${arch.cycles.current}（新增 ${arch.cycles.new.length} / 已消除 ${arch.cycles.resolved.length}）`)
  console.log(`超 1000 行文件: baseline ${arch.files.baselineOversized} -> current ${arch.files.currentOversized}（新增 ${arch.files.newOversized.length} / 继续增长 ${arch.files.grownOversized.length} / 缩减 ${arch.files.shrunkOversized.length} / 已消除 ${arch.files.resolvedOversized.length}）`)
  console.log(`501-1000 行预警文件: ${Object.keys(arch.files.warningsOver500).length} 个（仅预警，不阻断）`)
  if (arch.violations.all.length > 0) {
    console.log('当前依赖违规明细（已冻结在基线内）:')
    for (const v of arch.violations.all) console.log(`  [base] ${v.rule} ${v.file}${v.line ? `:${v.line}` : ''} -> ${v.target}`)
  }
  if (arch.cycles.all.length > 0) {
    console.log('当前模块循环（已冻结在基线内）:')
    for (const c of arch.cycles.all) console.log(`  [base] ${c.signature}`)
  }
  if (arch.issues.length > 0) {
    console.log('FAIL 架构门禁问题:')
    for (const issue of arch.issues) console.log(`  - ${issue}`)
  } else {
    console.log('PASS 无新增依赖违规 / 循环 / 超长文件增长')
  }

  console.log('\n-- 3. 未归属生产 UI 全局复用守卫 --')
  console.log(`生产 UI 候选 ${globalReuse.candidateFiles} 个；面板归属 ${globalReuse.coveredFiles} 个；受保护左栏基线豁免 ${globalReuse.allowlistedFiles} 个；守卫扫描 ${globalReuse.scannedFiles} 个`)
  const cssGuard = globalReuse.controlSkin
  if (cssGuard) {
    console.log(`生产 CSS 候选 ${cssGuard.candidateFiles} 个；面板归属 ${cssGuard.coveredFiles} 个；受保护左栏豁免 ${cssGuard.allowlistedFiles} 个；皮肤守卫扫描 ${cssGuard.scannedFiles} 个（全局存量基线 ${cssGuard.baselineFiles} 个文件，零容忍）`)
    if (!cssGuard.ok) {
      console.log(`FAIL 未登记生产 CSS 新增控件皮肤覆盖（超基线文件：${cssGuard.excessFiles.join(', ')}）:`)
      for (const v of cssGuard.violations.slice(0, options.maxViolations)) {
        console.log(`  - ${v.file}:${v.line} ${v.rule} ${v.selector} { ${v.props.join(', ')} }`)
      }
    }
  }
  if (globalReuse.ok) {
    console.log('PASS 未登记生产 UI 零原生控件 / 零非公共控件包装器')
  } else {
    console.log(`FAIL 未登记生产 UI 新增 ${globalReuse.violations.length} 个违规控件调用:`)
    for (const v of globalReuse.violations.slice(0, options.maxViolations)) {
      console.log(`  - ${v.file}:${v.line}:${v.column} <${v.tag}> ${v.rule}${v.module ? ` (source: ${v.module})` : ''}`)
    }
    if (globalReuse.violations.length > options.maxViolations) console.log(`  ... 还有 ${globalReuse.violations.length - options.maxViolations} 条，使用 --json 查看全部`)
  }

  console.log('\n-- 4. 逐面板复用检查（含业务组合） --')
  for (const result of evaluation.results) {
    if (!result.ok) {
      console.log(formatPanelHuman(result, options.maxViolations))
      console.log('')
      continue
    }
    const s = result.standard
    const c = result.composite
    const pct = (v) => (v === null ? 'N/A' : `${v.toFixed(1)}%`)
    console.log(`[PASS] ${result.id} (${result.kind}${result.strict ? ', strict' : ', legacy'}) 标准 ${s.numerator}/${s.denominator}=${pct(s.percent)} 违规=${s.violations.length} 豁免=${s.exemptionCount} | 组合 ${c.status === 'N/A' ? 'N/A' : `${c.numerator}/${c.denominator}=${pct(c.percent)}`}`)
  }
  const prod = evaluation.production
  const prev = evaluation.preview
  const sum = (list, pick) => list.reduce((acc, r) => acc + pick(r), 0)
  console.log('\n-- 5. 汇总 --')
  console.log(`生产面板 ${prod.length}: 标准控件 ${sum(prod, (r) => r.standard.numerator)}/${sum(prod, (r) => r.standard.denominator)} 违规=${sum(prod, (r) => r.standard.violations.length)} | 业务组合 ${sum(prod, (r) => r.composite.numerator)}/${sum(prod, (r) => r.composite.denominator)} (N/A ${prod.filter((r) => r.composite.status === 'N/A').length})`)
  console.log(`离线预览 ${prev.length}: 标准控件 ${sum(prev, (r) => r.standard.numerator)}/${sum(prev, (r) => r.standard.denominator)} 违规=${sum(prev, (r) => r.standard.violations.length)} | 业务组合 N/A ${prev.filter((r) => r.composite.status === 'N/A').length}`)
  console.log(`面板门禁: 通过 ${evaluation.results.filter((r) => r.ok).length} / 失败 ${evaluation.results.filter((r) => !r.ok).length} / 登记表问题 ${validation.issues.length}`)
  console.log(`结论: ${ok ? 'PASS' : 'FAIL'}`)
  process.exit(ok ? 0 : 1)
}

main()
