#!/usr/bin/env node
/**
 * npm run test:panel-reuse [-- --panel <panel-id>] [--json]
 *
 * Pure Node static AST gate. No browser, no model calls, no writes.
 */
import path from 'node:path'
import { createProject } from './lib/core.mjs'
import { loadRegistry, validateRegistry, REGISTRY_PATH } from './lib/registry.mjs'
import { evaluatePanel, evaluateAllPanels, formatPanelHuman, summarize } from './lib/panel-check.mjs'

function parseArgs(argv) {
  const options = { json: false, panel: null, maxViolations: 20, root: process.cwd() }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--json') options.json = true
    else if (arg === '--panel' || arg.startsWith('--panel=')) {
      const value = arg.includes('=') ? arg.slice('--panel='.length) : argv[++i]
      if (!value) throw new Error('--panel requires a panel id')
      options.panel = value
    } else if (arg === '--max-violations' || arg.startsWith('--max-violations=')) {
      const value = arg.includes('=') ? arg.slice('--max-violations='.length) : argv[++i]
      options.maxViolations = Number(value)
      if (!Number.isInteger(options.maxViolations) || options.maxViolations < 0) throw new Error('--max-violations must be a non-negative integer')
    } else if (arg === '--root' || arg.startsWith('--root=')) {
      const value = arg.includes('=') ? arg.slice('--root='.length) : argv[++i]
      if (!value) throw new Error('--root requires a directory')
      options.root = path.resolve(value)
    } else if (arg === '--help' || arg === '-h') {
      options.help = true
    } else {
      throw new Error(`unknown argument: ${arg}`)
    }
  }
  return options
}

function main() {
  let options
  try {
    options = parseArgs(process.argv.slice(2))
  } catch (error) {
    console.error(`[panel-reuse] ${error.message}`)
    process.exit(2)
  }
  if (options.help) {
    console.log('用法: npm run test:panel-reuse [-- --panel <panel-id>] [--json] [--max-violations <n>]')
    process.exit(0)
  }
  const root = options.root
  const project = createProject(root)
  let registry
  try {
    registry = loadRegistry(root)
  } catch (error) {
    console.error(`[panel-reuse] failed to load ${REGISTRY_PATH}: ${error.message}`)
    process.exit(2)
  }
  const validation = validateRegistry(project, registry)
  const panels = Array.isArray(registry.panels) ? registry.panels : []
  if (options.panel) {
    const target = panels.find((panel) => panel && panel.id === options.panel)
    if (!target) {
      console.error(`[panel-reuse] unknown panel id '${options.panel}' (未被 panel-registry.json 登记)`)
      process.exit(2)
    }
    const result = evaluatePanel(project, target, registry, validation.computed.get(target.id) ?? null)
    const ok = result.ok && validation.issues.length === 0
    if (options.json) {
      console.log(JSON.stringify({ ok, command: 'test:panel-reuse', panel: options.panel, registry: { issues: validation.issues, warnings: validation.warnings }, result }, null, 2))
    } else {
      if (validation.issues.length > 0) {
        console.log('[FAIL] registry check issues:')
        for (const issue of validation.issues) console.log(`  - ${issue}`)
      }
      for (const warning of validation.warnings) console.log(`  WARN: ${warning}`)
      console.log(formatPanelHuman(result, options.maxViolations))
      console.log(`\n结论: ${ok ? 'PASS' : 'FAIL'} (panel=${options.panel})`)
    }
    process.exit(ok ? 0 : 1)
  }

  const evaluation = evaluateAllPanels(project, registry, validation.computed)
  const summary = summarize(evaluation.results)
  const allOk = validation.issues.length === 0 && evaluation.results.every((r) => r.ok)
  if (options.json) {
    console.log(JSON.stringify({
      ok: allOk,
      command: 'test:panel-reuse',
      registry: { issues: validation.issues, warnings: validation.warnings, panels: panels.length },
      summary,
      production: evaluation.production,
      preview: evaluation.preview,
      results: evaluation.results,
    }, null, 2))
  } else {
    console.log('== 不加班工作台 · 逐面板组件复用检查 (test:panel-reuse) ==')
    if (validation.issues.length > 0) {
      console.log(`\n[FAIL] 登记表核对 (${validation.issues.length} 项):`)
      for (const issue of validation.issues) console.log(`  - ${issue}`)
    }
    for (const warning of validation.warnings) console.log(`  WARN: ${warning}`)
    console.log('\n-- 生产面板 --')
    for (const result of evaluation.production) console.log(`${formatPanelHuman(result, options.maxViolations)}\n`)
    console.log('-- 离线预览面板（与生产分榜） --')
    for (const result of evaluation.preview) console.log(`${formatPanelHuman(result, options.maxViolations)}\n`)
    console.log('-- 汇总 --')
    console.log(`面板数: ${summary.panels} (生产 ${evaluation.production.length} / 预览 ${evaluation.preview.length}) 通过 ${summary.passed} / 失败 ${summary.failed} / 登记表问题 ${validation.issues.length}`)
    console.log(`标准控件复用率(合计, 仅参考不抵消): ${summary.standard.numerator}/${summary.standard.denominator} = ${summary.standard.percent ?? 'N/A'}% 违规=${summary.standard.violations}`)
    console.log(`业务组合复用率(合计, 仅参考不抵消): ${summary.composite.numerator}/${summary.composite.denominator} = ${summary.composite.percent ?? 'N/A'}% N/A面板=${summary.composite.naPanels}`)
    console.log(`控件皮肤覆盖(逐面板合计, 含共享文件重复计数; 当前违规 ${summary.controlSkin?.violations ?? 0}，基线 0 零容忍)`)
    console.log(`结论: ${allOk ? 'PASS' : 'FAIL'}`)
  }
  process.exit(allOk ? 0 : 1)
}

main()
