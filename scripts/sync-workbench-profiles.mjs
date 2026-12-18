// Offline initialization only. Both profiles belong to the same private Home.
import { readFileSync, renameSync, writeFileSync, realpathSync, lstatSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { parseDocument } from 'yaml'
import { resolveWorkbenchPaths } from '../server/runtime/config.ts'

export function planSync(web, sdk, initializeImages = false) {
  const docs = [web, sdk].map(text => {
    const doc = parseDocument(text)
    if (doc.errors.length || doc.warnings.length || !Array.isArray(doc.toJS({ maxAliasCount: 0 }))) throw Error('patch')
    return doc
  })
  const entry = (doc, id) => {
    const rows = doc.toJS({ maxAliasCount: 0 })
    const index = rows.findIndex(row => row?.id === id)
    if (index < 0) return undefined
    if (rows.filter(row => row?.id === id).length !== 1 || rows[index].disabled || rows[index].name !== `dsh-${id}`) throw Error('entry')
    return { index, config: rows[index].config ?? {} }
  }
  const source = entry(docs[0], 'opencode-go')?.config
  if (!Array.isArray(source?.accounts) || !source.accounts.length || source.enabled === false) throw Error('accounts')
  const accounts = source.accounts.map(({ id, enabled, apiKeyEnv }, i) => {
    if (typeof id !== 'string' || !/^[\w-]{1,128}$/.test(id) || typeof enabled !== 'boolean' ||
        typeof apiKeyEnv !== 'string' || !/^DSH_OPENCODE_GO_ACCOUNT_[A-Z0-9_]+$/.test(apiKeyEnv)) throw Error('ref')
    return { id, name: `Go ${i + 1}`, enabled, apiKeyEnv }
  })
  if (!accounts.some(a => a.enabled && a.apiKeyEnv === source.apiKeyEnv)) throw Error('selection')
  const target = entry(docs[1], 'opencode-go')
  const refs = { accounts, apiKeyEnv: source.apiKeyEnv }
  if (!target) docs[1].add({ id: 'opencode-go', name: 'dsh-opencode-go', config: refs })
  else {
    if (target.config.enabled === false || target.config.accounts?.some(a => !accounts.some(b => b.id === a.id && b.apiKeyEnv === a.apiKeyEnv))) throw Error('conflict')
    for (const [key, value] of Object.entries(refs)) docs[1].setIn([target.index, 'config', key], value)
  }
  if (initializeImages) {
    // User-selected preset; never overwrite a later explicit choice.
    const defaults = { imageModel: 'gpt-image-2.6-flare', imageQuality: 'auto', imageGeneration: true, imageEditing: true, imageShortcut: true, imageViewer: true, imageSketch: false, imageSketchAgent: false }
    for (const doc of docs) {
      const row = entry(doc, 'codex-subscription')
      if (!row) doc.add({ id: 'codex-subscription', name: 'dsh-codex-subscription', config: defaults })
      else for (const [k, v] of Object.entries(defaults)) if (!(k in row.config)) doc.setIn([row.index, 'config', k], v)
    }
  }
  return [initializeImages ? String(docs[0]) : web, String(docs[1])]
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  try {
    const { dshHome } = resolveWorkbenchPaths()
    const home = realpathSync(dshHome)
    if (home !== dshHome || (process.env.DSH_HOME && home === realpathSync(process.env.DSH_HOME))) throw Error('home')
    const files = ['web', 'sdk'].map(profile => {
      const path = join(home, 'profiles', profile, 'cordis.patch.yml')
      if (realpathSync(path) !== path || !lstatSync(path).isFile()) throw Error('path')
      return path
    })
    const original = files.map(path => readFileSync(path, 'utf8'))
    const planned = planSync(...original, process.argv.includes('--init-images'))
    const apply = process.argv.includes('--apply')
    files.forEach((path, i) => {
      if (original[i] === planned[i]) return
      if (apply) {
        const temp = `${path}.${randomUUID()}.tmp`
        writeFileSync(temp, planned[i], { flag: 'wx', mode: 0o600 })
        if (readFileSync(path, 'utf8') !== original[i]) throw Error('changed')
        renameSync(temp, path)
      }
      console.log(i ? 'sdk' : 'web', apply ? 'updated' : 'would update')
    })
    console.log('Profile references checked; no model call.')
  } catch (error) {
    const code = ['patch','entry','accounts','ref','selection','conflict','home','path','changed'].includes(error.message) ? error.message : 'configuration'
    console.error(`Sync stopped (${code}). Check isolated profiles and account selection.`)
    process.exitCode = 1
  }
}
