import { createHash, randomBytes } from 'node:crypto'
import { mkdir, open, readFile, rename, rm } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import type { BrainDocument } from '../../shared/brain-contract.ts'

export function sha256Hex(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

export interface BrainPaths {
  rootDir: string
  myBrain: string
  stateDir: string
  statePath: string
  tombstonesDir: string
  memoryDir: string
}

/** 只从传入 rootDir 解析 <rootDir>/MyBrain，不接受任意库路径。 */
export function brainPaths(rootDir: string): BrainPaths {
  const resolvedRoot = resolve(rootDir)
  const myBrain = join(resolvedRoot, 'MyBrain')
  const stateDir = join(myBrain, '.brain')
  return {
    rootDir: resolvedRoot,
    myBrain,
    stateDir,
    statePath: join(stateDir, 'state.json'),
    tombstonesDir: join(stateDir, 'tombstones'),
    memoryDir: join(myBrain, 'memory'),
  }
}

export async function syncDirectory(dirPath: string): Promise<void> {
  let handle: Awaited<ReturnType<typeof open>> | undefined
  try {
    handle = await open(dirPath, 'r')
    await handle.sync()
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code === 'EPERM' || code === 'EISDIR' || code === 'EINVAL' || code === 'ENOTSUP' || code === 'EBADF') return
    throw error
  } finally {
    await handle?.close().catch(() => undefined)
  }
}

/** 同目录临时文件写入 → fsync → rename → fsync 目录。 */
export async function atomicWriteFile(filePath: string, data: string): Promise<void> {
  const dir = dirname(filePath)
  await mkdir(dir, { recursive: true })
  const tmp = `${filePath}.${process.pid}.${randomBytes(6).toString('hex')}.tmp`
  let handle: Awaited<ReturnType<typeof open>> | undefined
  try {
    handle = await open(tmp, 'wx', 0o600)
    await handle.writeFile(data, 'utf8')
    await handle.sync()
    await handle.close()
    handle = undefined
    await rename(tmp, filePath)
    await syncDirectory(dir)
  } catch (error) {
    await handle?.close().catch(() => undefined)
    await rm(tmp, { force: true }).catch(() => undefined)
    throw error
  }
}

export async function writeIfChanged(filePath: string, data: string): Promise<boolean> {
  try {
    const existing = await readFile(filePath, 'utf8')
    if (existing === data) return false
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
  await atomicWriteFile(filePath, data)
  return true
}

export async function readTextIfExists(filePath: string): Promise<string | null> {
  try {
    return await readFile(filePath, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw error
  }
}

export async function removeFileIfExists(filePath: string): Promise<void> {
  await rm(filePath, { force: true })
}

function yamlString(value: string): string {
  return JSON.stringify(value)
}

function yamlStringArray(values: readonly string[]): string {
  return `[${values.map((value) => yamlString(value)).join(', ')}]`
}

const BINDING_YAML_KEYS: ReadonlyArray<[keyof BrainDocument['bindings'], string]> = [
  ['personaId', 'persona_id'],
  ['productId', 'product_id'],
  ['channel', 'channel'],
  ['module', 'module'],
  ['ruleKey', 'rule_key'],
]

/**
 * 人类可读投影：简单、稳定、可由 YAML 1.2 解析器解析的 front matter（JSON 风格的引号标量）
 * + 第二个 `---` 之后逐字保留的纯文本正文。状态文件才是唯一真相。
 */
export function renderDocumentMarkdown(doc: BrainDocument): string {
  const lines: string[] = []
  lines.push('---')
  lines.push('schema_version: 1')
  lines.push(`id: ${yamlString(doc.id)}`)
  lines.push(`revision: ${doc.revision}`)
  lines.push(`previous_revision: ${doc.previousRevision === null ? 'null' : String(doc.previousRevision)}`)
  lines.push(`hash: ${yamlString(doc.hash)}`)
  lines.push(`type: ${yamlString(doc.type)}`)
  lines.push(`title: ${yamlString(doc.title)}`)
  lines.push(`status: ${yamlString(doc.status)}`)
  lines.push(`scope: ${yamlString(doc.scope)}`)
  lines.push(`project_id: ${doc.projectId === null ? 'null' : yamlString(doc.projectId)}`)
  lines.push(`template_key: ${yamlString(doc.templateKey)}`)
  lines.push(`template_version: ${doc.templateVersion}`)
  const bindings = BINDING_YAML_KEYS.filter(([key]) => doc.bindings[key] !== undefined)
  if (bindings.length === 0) {
    lines.push('bindings: {}')
  } else {
    lines.push('bindings:')
    for (const [key, yamlKey] of bindings) {
      lines.push(`  ${yamlKey}: ${yamlString(doc.bindings[key] as string)}`)
    }
  }
  lines.push(`authority: ${yamlString(doc.authority)}`)
  lines.push(`attribution: ${yamlString(doc.attribution)}`)
  lines.push(`privacy: ${yamlString(doc.privacy)}`)
  lines.push(`confidence: ${yamlString(doc.confidence)}`)
  lines.push(`created_at: ${yamlString(doc.createdAt)}`)
  lines.push(`updated_at: ${yamlString(doc.updatedAt)}`)
  lines.push(`valid_from: ${yamlString(doc.validFrom)}`)
  lines.push(`valid_to: ${doc.validTo === null ? 'null' : yamlString(doc.validTo)}`)
  lines.push(`restored_from: ${doc.restoredFrom === null ? 'null' : String(doc.restoredFrom)}`)
  lines.push(`tags: ${yamlStringArray(doc.tags)}`)
  if (doc.sources.length === 0) {
    lines.push('sources: []')
  } else {
    lines.push('sources:')
    for (const source of doc.sources) {
      lines.push(`  - kind: ${yamlString(source.kind)}`)
      lines.push(`    text: ${yamlString(source.text)}`)
    }
  }
  lines.push(`revision_note: ${yamlString(doc.revisionNote)}`)
  lines.push('---')
  return `${lines.join('\n')}\n${doc.body}`
}
