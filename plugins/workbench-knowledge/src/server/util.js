/**
 * No996 Workbench Knowledge — small pure helpers (hashing, text, extensions,
 * atomic writes, lock-file probing, session ids) with no controller state.
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { dirname, extname, isAbsolute, relative, resolve } from 'node:path'
import { EDITABLE_EXT, IMAGE_MIME, RESERVED_OBJECT_KEYS, TEXT_EXT } from './config.js'
import { KnowledgeError } from './errors.js'

export function sha256(input) {
  return createHash('sha256').update(input).digest('hex')
}

export function samePath(a, b) {
  const left = resolve(a)
  const right = resolve(b)
  return process.platform === 'win32' ? left.toLowerCase() === right.toLowerCase() : left === right
}

export function isWithin(root, candidate) {
  const rel = relative(resolve(root), resolve(candidate))
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))
}

export function envValue(env, key) {
  const value = env?.[key]
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

export function parseFrontmatter(text) {
  const src = String(text ?? '').replace(/^\uFEFF/, '')
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(src)
  if (!match) return { data: {}, body: src, hasFrontmatter: false }
  const data = {}
  const lines = match[1].split(/\r?\n/)
  for (let i = 0; i < lines.length; i += 1) {
    const m = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(lines[i])
    if (!m) continue
    let value = m[2].trim()
    if (/^[|>][+-]?$/.test(value)) {
      const block = []
      let j = i + 1
      while (j < lines.length && (/^\s+/.test(lines[j]) || lines[j].trim() === '')) {
        block.push(lines[j].replace(/^\s+/, ''))
        j += 1
      }
      i = j - 1
      value = block.join(' ').trim()
    } else if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    data[m[1]] = value
  }
  return { data, body: src.slice(match[0].length), hasFrontmatter: true }
}

export function nowIso() {
  return new Date().toISOString()
}

export function pathExt(rel) {
  return extname(rel).toLowerCase()
}

export function isTextPath(rel) {
  return TEXT_EXT.has(pathExt(rel))
}

export function isEditablePath(rel) {
  return EDITABLE_EXT.has(pathExt(rel))
}

export function isImagePath(rel) {
  return IMAGE_MIME.has(pathExt(rel))
}

export function matchesBytes(buf, bytes, offset = 0) {
  if (buf.length < offset + bytes.length) return false
  for (let i = 0; i < bytes.length; i += 1) {
    if (buf[offset + i] !== bytes[i]) return false
  }
  return true
}

/** Check the declared image extension against the file's leading bytes. */
export function looksLikeImage(ext, buf) {
  switch (ext) {
    case '.png': return matchesBytes(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    case '.jpg':
    case '.jpeg': return matchesBytes(buf, [0xff, 0xd8, 0xff])
    case '.gif': return matchesBytes(buf, [0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) || matchesBytes(buf, [0x47, 0x49, 0x46, 0x38, 0x39, 0x61])
    case '.webp': return matchesBytes(buf, [0x52, 0x49, 0x46, 0x46]) && matchesBytes(buf, [0x57, 0x45, 0x42, 0x50], 8)
    case '.bmp': return matchesBytes(buf, [0x42, 0x4d])
    case '.avif': {
      if (!matchesBytes(buf, [0x66, 0x74, 0x79, 0x70], 4)) return false
      const brand = buf.subarray(8, 12).toString('latin1')
      return brand === 'avif' || brand === 'avis'
    }
    case '.svg': {
      const head = buf.subarray(0, 4096).toString('utf8').replace(/^\uFEFF/, '').trimStart()
      if (!/^(?:<\?xml[\s\S]*?\?>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(head)) return false
      return !/<script[\s>]/i.test(head) && !/<!ENTITY/i.test(head)
    }
    default: return false
  }
}

export function own(object, key) {
  return Boolean(object) && Object.prototype.hasOwnProperty.call(object, key)
}

export function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

export function oneLine(value, max = 500) {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, max)
}

export function normalizeField(value) {
  const text = String(value ?? '').replace(/\r\n?/g, '\n').trim()
  return text === '待补充' ? '' : text
}

export function sectionValue(body, title) {
  const lines = String(body ?? '').split(/\r?\n/)
  const pattern = new RegExp(`^##\\s*${title}\\s*$`)
  let start = -1
  for (let i = 0; i < lines.length; i += 1) {
    if (pattern.test(lines[i])) {
      start = i + 1
      break
    }
  }
  if (start < 0) return ''
  const out = []
  for (let i = start; i < lines.length; i += 1) {
    if (/^#{1,6}\s/.test(lines[i])) break
    out.push(lines[i])
  }
  return normalizeField(out.join('\n'))
}

export function encodeLinkPath(rel) {
  return String(rel ?? '').split('/').map((segment) => segment.replace(/[ %#?[\]()<>]/g, (ch) => encodeURIComponent(ch))).join('/')
}

export function escapeTableCell(value) {
  return String(value ?? '').replace(/\r?\n/g, ' ').replace(/\\/g, '\\\\').replace(/\|/g, '\\|').trim()
}

export async function atomicWrite(path, content) {
  await mkdir(dirname(path), { recursive: true })
  const tmp = `${path}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2)}.tmp`
  await writeFile(tmp, content, 'utf8')
  try {
    await rename(tmp, path)
  } catch (error) {
    await unlink(tmp).catch(() => {})
    throw error
  }
}

export function readLockFile(file) {
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8'))
    return isPlainObject(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false
  if (pid === process.pid) return true
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    if (error?.code === 'EPERM') return true
    return false
  }
}

export function normalizeSessionIdValue(raw) {
  if (typeof raw !== 'string') throw new KnowledgeError(400, 'INVALID_SESSION_ID', 'sessionId 无效')
  const id = raw.trim()
  if (!id || id.length > 128 || /[\x00-\x1f\x7f]/.test(id) || RESERVED_OBJECT_KEYS.has(id)) {
    throw new KnowledgeError(400, 'INVALID_SESSION_ID', 'sessionId 必须为非空且不超过 128 个字符')
  }
  return id
}

export function libraryIdFor(root) {
  return `kb_${sha256(resolve(root)).slice(0, 16)}`
}

export async function readSettings(file) {
  try {
    const parsed = JSON.parse(await readFile(file, 'utf8'))
    return isPlainObject(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

export function sleep(ms) {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms))
}
