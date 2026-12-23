/**
 * No996 Workbench Knowledge — persona / persona-template document helpers.
 *
 * A persona is an ordinary Markdown file in the bound knowledge library.
 * Identification uses only the frontmatter `kind` field plus the legacy
 * `01-关于我/` path rule (never the `persona` frontmatter key, which the
 * knowledge bridge reserves for scope IDs). The starter templates are plain
 * Markdown files shipped inside the plugin package.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  PERSONA_DIR,
  PERSONA_KIND,
  PERSONA_TEMPLATE_ASSETS_SUBDIR,
  PERSONA_TEMPLATE_DIR,
  PERSONA_TEMPLATE_KIND,
} from './config.js'
import { KnowledgeError } from './errors.js'
import { parseFrontmatter } from './util.js'

const MAX_TEMPLATE_ASSET_BYTES = 256 * 1024

function oneLine(value, max) {
  return String(value ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
}

/** Read the frontmatter `kind` value (trimmed string; empty when absent). */
export function personaKindOf(content) {
  try {
    const data = parseFrontmatter(content).data
    return typeof data.kind === 'string' ? data.kind.trim() : ''
  } catch {
    return ''
  }
}

/**
 * Classify a library-relative Markdown path + content.
 * - `kind: persona-template` → template
 * - `kind: persona` → persona
 * - no `kind` and under legacy `01-关于我/` (excluding the template folder) → persona
 * Everything else (ordinary business docs, templates without marker, docs with
 * another explicit kind) is not returned as persona or template.
 */
export function classifyPersonaDocument(rel, content) {
  const clean = String(rel ?? '').replace(/\\/g, '/')
  const kind = personaKindOf(content)
  if (kind === PERSONA_TEMPLATE_KIND) return 'persona-template'
  if (kind === PERSONA_KIND) return 'persona'
  if (kind) return null
  if (!clean.startsWith(`${PERSONA_DIR}/`)) return null
  if (clean === PERSONA_TEMPLATE_DIR || clean.startsWith(`${PERSONA_TEMPLATE_DIR}/`)) return null
  return 'persona'
}

/** Title from frontmatter.title, the first level-1 heading, or the filename. */
export function personaTitleFromDoc(rel, content) {
  let parsed
  try {
    parsed = parseFrontmatter(content)
  } catch {
    parsed = { data: {}, body: String(content ?? '') }
  }
  const declared = oneLine(parsed.data?.title, 200)
  if (declared) return declared
  const heading = /^#\s+(.+?)\s*#*\s*$/m.exec(parsed.body ?? '')
  if (heading && oneLine(heading[1], 200)) return oneLine(heading[1], 200)
  const fallback = basename(String(rel ?? ''), '.md').replace(/\.(?:markdown)$/i, '')
  return oneLine(fallback, 200) || '未命名角色'
}

/** Short plain-text excerpt of the document body (frontmatter/headings omitted). */
export function personaExcerptFromDoc(content, max = 160) {
  let body
  try {
    body = parseFrontmatter(content).body
  } catch {
    body = String(content ?? '')
  }
  const lines = []
  for (const raw of String(body).split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    if (/^#{1,6}\s/.test(line)) continue
    if (/^>/.test(line)) continue
    if (/^```/.test(line)) continue
    if (/^[-*+]\s*$/.test(line)) continue
    const cleaned = line
      .replace(/^[-*+]\s+/, '')
      .replace(/^\d+[.)]\s+/, '')
      .replace(/[*_`~]/g, '')
      .trim()
    if (!cleaned) continue
    lines.push(cleaned)
    if (lines.join(' ').length >= max) break
  }
  return oneLine(lines.join(' '), max)
}

/** Build a minimal safe frontmatter header for a persona/role document. */
export function personaFrontmatter(kind, title) {
  const safeKind = kind === PERSONA_TEMPLATE_KIND ? PERSONA_TEMPLATE_KIND : PERSONA_KIND
  const safeTitle = oneLine(title, 200).replace(/"/g, "'")
  return `---\nkind: ${safeKind}\ntitle: "${safeTitle}"\n---\n\n`
}

function findAssetsDir(explicitDir) {
  const candidates = []
  if (typeof explicitDir === 'string' && explicitDir.trim()) candidates.push(resolve(explicitDir))
  let dir = dirname(fileURLToPath(import.meta.url))
  for (let depth = 0; depth < 6; depth += 1) {
    candidates.push(join(dir, PERSONA_TEMPLATE_ASSETS_SUBDIR))
    candidates.push(join(dir, '..', PERSONA_TEMPLATE_ASSETS_SUBDIR))
    const parent = dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  const seen = new Set()
  for (const candidate of candidates) {
    const normalized = resolve(candidate)
    if (seen.has(normalized)) continue
    seen.add(normalized)
    try {
      if (statSync(normalized).isDirectory()) return normalized
    } catch {
      // try the next package-relative location
    }
  }
  return null
}

/**
 * Load the starter templates shipped with the plugin package. They are plain
 * Markdown resources, never client constants. Throws a KnowledgeError when the
 * packaged resources are missing so callers can fail without writing a marker.
 */
export function loadPersonaTemplateSeeds(explicitDir) {
  const assetsDir = findAssetsDir(explicitDir)
  if (!assetsDir) {
    throw new KnowledgeError(500, 'PERSONA_TEMPLATE_ASSETS_MISSING', '人设模板种子资源缺失，未写入模板')
  }
  let names
  try {
    names = readdirSync(assetsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.md$/i.test(entry.name) && !entry.name.endsWith('.tmp'))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b, 'en'))
  } catch {
    throw new KnowledgeError(500, 'PERSONA_TEMPLATE_ASSETS_UNREADABLE', '无法读取人设模板种子资源')
  }
  if (names.length === 0) {
    throw new KnowledgeError(500, 'PERSONA_TEMPLATE_ASSETS_MISSING', '人设模板种子资源为空，未写入模板')
  }
  const seeds = []
  for (const name of names) {
    let content
    try {
      const info = statSync(join(assetsDir, name))
      if (!info.isFile() || info.size > MAX_TEMPLATE_ASSET_BYTES) {
        throw new KnowledgeError(500, 'PERSONA_TEMPLATE_ASSETS_INVALID', '人设模板种子资源无效')
      }
      content = readFileSync(join(assetsDir, name), 'utf8')
    } catch (error) {
      if (error instanceof KnowledgeError) throw error
      throw new KnowledgeError(500, 'PERSONA_TEMPLATE_ASSETS_UNREADABLE', '无法读取人设模板种子资源')
    }
    if (!content.trim()) throw new KnowledgeError(500, 'PERSONA_TEMPLATE_ASSETS_INVALID', '人设模板种子内容为空')
    if (personaKindOf(content) !== PERSONA_TEMPLATE_KIND) {
      throw new KnowledgeError(500, 'PERSONA_TEMPLATE_ASSETS_INVALID', '人设模板种子缺少 kind: persona-template 标记')
    }
    seeds.push({ name: basename(name), content })
  }
  return { dir: assetsDir, seeds }
}

export function personaTemplateAssetsExist(explicitDir) {
  const assetsDir = findAssetsDir(explicitDir)
  if (!assetsDir) return false
  try {
    return existsSync(assetsDir) && readdirSync(assetsDir).some((name) => /\.md$/i.test(name))
  } catch {
    return false
  }
}
